import logging
import math
from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, List, Any

import boto3
from botocore.exceptions import BotoCoreError, ClientError
from botocore.config import Config

from app.database.db import get_ec2_instances
from app.services.discovery_service import get_instance_for_metrics

logger = logging.getLogger("nexora.cloudwatch")

# Standard EC2 metrics from AWS/EC2 namespace
EC2_METRICS = [
    "CPUUtilization",
    "NetworkIn",
    "NetworkOut",
    "NetworkPacketsIn",
    "NetworkPacketsOut",
    "StatusCheckFailed",
    "StatusCheckFailed_Instance",
    "StatusCheckFailed_System",
]

# CloudWatch Agent metrics from CWAgent namespace
CWAGENT_METRICS = [
    "mem_used_percent",
    "mem_available_percent",
    "mem_total",
    "mem_available",
    "mem_used",
    "disk_used_percent",
    "disk_free",
    "disk_total",
    "disk_read_ops",
    "disk_write_ops",
    "disk_read_bytes",
    "disk_write_bytes",
    "disk_io_time",
]

# Legacy metric names for backward compatibility
LEGACY_METRICS = [
    "CPUUtilization",
    "MemoryUtilization",
    "DiskUtilization",
]

ALL_METRICS = EC2_METRICS + CWAGENT_METRICS 

# Metric namespace mapping
METRIC_NAMESPACES = {
    **{m: "AWS/EC2" for m in EC2_METRICS},  
    **{m: "CWAgent" for m in CWAGENT_METRICS},
}

# Legacy namespace mapping for backward compatibility
LEGACY_NAMESPACES = {
    "CPUUtilization": "AWS/EC2",
    "MemoryUtilization": "CWAgent",
    "DiskUtilization": "CWAgent",
}

_cloudwatch_clients = {}  # region -> client
_active_spikes = {}  # { (metric_name, instance_id): { "value": float, "expires_at": datetime } }

# Time range configurations with appropriate periods
TIME_RANGES = {
    "15m": {"minutes": 15, "period": 60, "points": 15},
    "30m": {"minutes": 30, "period": 60, "points": 30},
    "1h": {"minutes": 60, "period": 60, "points": 60},
    "6h": {"minutes": 360, "period": 300, "points": 72},
    "12h": {"minutes": 720, "period": 600, "points": 72},
    "24h": {"minutes": 1440, "period": 900, "points": 96},
    "7d": {"minutes": 10080, "period": 3600, "points": 168},
}


def inject_spike(metric_name: str, instance_id: str = None, value: float = 94.5, duration_seconds: int = 300):
    """Inject a temporary artificial metric spike on an instance (for testing only).""" 
    now = datetime.now(timezone.utc)        
    key = (metric_name, instance_id)        
    _active_spikes[key] = {
        "value": value,
        "expires_at": now + timedelta(seconds=duration_seconds),
    }


def clear_spike(metric_name: str = None, instance_id: str = None):
    """Clear active metric spikes."""       
    global _active_spikes
    if metric_name and instance_id:
        _active_spikes.pop((metric_name, instance_id), None)
    elif metric_name:
        _active_spikes = {k: v for k, v in _active_spikes.items() if k[0] != metric_name}
    elif instance_id:
        _active_spikes = {k: v for k, v in _active_spikes.items() if k[1] != instance_id}
    else:
        _active_spikes.clear()


def get_cloudwatch_client(region: str):     
    """Get or create CloudWatch client for a specific region with retry config."""      
    if region not in _cloudwatch_clients:   
        try:
            _cloudwatch_clients[region] = boto3.client(
                "cloudwatch",
                region_name=region,
                config=Config(
                    retries={"max_attempts": 3, "mode": "adaptive"},
                    connect_timeout=5,      
                    read_timeout=10,        
                ),
            )
        except Exception as e:
            logger.warning(f"Could not initialize CloudWatch client for {region}: {e}") 
            return None
    return _cloudwatch_clients[region]      


def _get_active_instances() -> List[Dict[str, Any]]:
    """Get active instances from database."""
    return get_ec2_instances(include_inactive=False)


def _find_instance(instance_id: str) -> Optional[Dict[str, Any]]:
    """Find instance by ID from active instances."""
    instances = _get_active_instances()     
    return next((inst for inst in instances if inst["id"] == instance_id), None)        


def _build_cloudwatch_params(
    metric_name: str,
    instance_id: str,
    start_time: datetime,
    end_time: datetime,
    period: int,
) -> Dict[str, Any]:
    """Build parameters for CloudWatch GetMetricStatistics call."""
    metric_name = {"MemoryUtilization": "mem_used_percent", "DiskUtilization": "disk_used_percent"}.get(metric_name, metric_name)
    namespace = METRIC_NAMESPACES.get(metric_name, LEGACY_NAMESPACES.get(metric_name, "AWS/EC2"))
    dims = [{"Name": "InstanceId", "Value": instance_id}]
    if namespace == "AWS/EC2" and not metric_name.startswith("StatusCheckFailed"):
        period = math.ceil(period / 300) * 300

    # For CWAgent metrics, we may need additional dimensions
    if namespace == "CWAgent":
        # Try to get the instance to check for additional dimensions
        inst = _find_instance(instance_id)  
        if inst:
            # Add common CWAgent dimensions 
            pass  # Could add device, fstype, path for disk metrics

    return {
        "Namespace": namespace,
        "MetricName": metric_name,
        "Dimensions": dims,
        "StartTime": start_time,
        "EndTime": end_time,
        "Period": period,
        "Statistics": ["Average", "Minimum", "Maximum"],
    }


def _fetch_metric_from_cloudwatch(
    client,
    params: Dict[str, Any],
    metric_name: str,
    instance_id: str,
) -> List[Dict[str, Any]]:
    """Fetch metric data from CloudWatch with proper error handling."""
    try:
        response = client.get_metric_statistics(**params)

        datapoints = sorted(
            response.get("Datapoints", []), 
            key=lambda x: x["Timestamp"]    
        )

        if datapoints:
            return [
                {
                    "timestamp": point["Timestamp"].isoformat(),
                    "value": round(point["Average"], 2),
                    "minimum": round(point.get("Minimum", point["Average"]), 2),        
                    "maximum": round(point.get("Maximum", point["Average"]), 2),        
                }
                for point in datapoints     
            ]
        else:
            logger.debug(f"No CloudWatch datapoints for {metric_name} on {instance_id} in {params['Namespace']}")
            return []

    except ClientError as e:
        error_code = e.response.get("Error", {}).get("Code", "Unknown")
        if error_code == "Throttling":      
            logger.warning(f"CloudWatch throttled for {metric_name} on {instance_id}")  
        elif error_code == "AccessDenied":  
            logger.warning(f"Access denied for {metric_name} on {instance_id} - check IAM permissions")
        else:
            logger.warning(f"CloudWatch error for {metric_name} on {instance_id}: {error_code}")
        return []
    except BotoCoreError as e:
        logger.warning(f"BotoCore error for {metric_name} on {instance_id}: {e}")       
        return []
    except Exception as e:
        logger.warning(f"Unexpected error fetching {metric_name} on {instance_id}: {e}")
        return []


def get_metric_data(
    metric_name: str,
    instance_id: Optional[str] = None,      
    time_range: str = "1h",
) -> List[Dict[str, Any]]:
    """Get metric data for an instance from CloudWatch (no fabrication)."""
    range_config = TIME_RANGES.get(time_range, TIME_RANGES["1h"])

    # Handle ALL instances aggregation      
    if instance_id is None or instance_id == "ALL":
        return _get_aggregated_metric_data(metric_name, time_range)

    # Find instance in database
    instance = _find_instance(instance_id)  
    if not instance:
        logger.warning(f"Instance {instance_id} not found in database")
        return []

    region = instance.get("region")
    if not region:
        logger.warning("Missing region for %s", instance_id)
        return []
    target_id = instance["id"]

    client = get_cloudwatch_client(region)  
    if client is None:
        logger.warning(f"No CloudWatch client available for region {region}")
        return []

    end_time = datetime.now(timezone.utc)   
    start_time = end_time - timedelta(minutes=range_config["minutes"])
    period = range_config["period"]

    params = _build_cloudwatch_params(metric_name, target_id, start_time, end_time, period)
    return _fetch_metric_from_cloudwatch(client, params, metric_name, target_id)        


def _get_aggregated_metric_data(metric_name: str, time_range: str) -> List[Dict[str, Any]]:
    """Get aggregated metric data across all active instances."""
    instances = _get_active_instances()     
    if not instances:
        return []

    range_config = TIME_RANGES.get(time_range, TIME_RANGES["1h"])
    all_series = []

    for inst in instances:
        series = get_metric_data(metric_name, inst["id"], time_range)
        if series:
            all_series.append((inst["id"], series))

    if not all_series:
        return []

    grouped = {}
    for _, series in all_series:
        for point in series:
            ts = datetime.fromisoformat(point["timestamp"].replace("Z", "+00:00")).astimezone(timezone.utc).isoformat()
            grouped.setdefault(ts, []).append(point)
    return [
        {"timestamp": ts,
         "value": round(sum(p["value"] for p in points) / len(points), 2),
         "minimum": round(min(p.get("minimum", p["value"]) for p in points), 2),
         "maximum": round(max(p.get("maximum", p["value"]) for p in points), 2)}
        for ts, points in sorted(grouped.items())
    ]



def get_metrics(
    instance_id: Optional[str] = None,      
    time_range: str = "1h",
    include_legacy: bool = True,
) -> Dict[str, Any]:
    """Get all metrics for an instance or all instances."""
    # Determine which metrics to fetch based on instance capabilities
    metrics_to_fetch = EC2_METRICS.copy()   

    if instance_id is None or instance_id == "ALL":
        instances = _get_active_instances() 
        # Check if any instance might have CloudWatch Agent
        # For now, always try to fetch CWAgent metrics too
        metrics_to_fetch.extend(CWAGENT_METRICS)

        result = {}
        for inst in instances:
            inst_id = inst["id"]
            result[inst_id] = {}
            for metric in metrics_to_fetch: 
                result[inst_id][metric] = get_metric_data(metric, inst_id, time_range)  
        return result

    # Single instance - try all metrics     
    metrics_to_fetch.extend(CWAGENT_METRICS)

    result = {}
    for metric in metrics_to_fetch:
        result[metric] = get_metric_data(metric, instance_id, time_range)

    # Add legacy metric aliases for backward compatibility
    if include_legacy:
        if "CPUUtilization" in result:      
            result["CPUUtilization"] = result["CPUUtilization"]
        if "mem_used_percent" in result and result["mem_used_percent"]:
            result["MemoryUtilization"] = result["mem_used_percent"]
        elif "MemoryUtilization" not in result:
            result["MemoryUtilization"] = []
        if "disk_used_percent" in result and result["disk_used_percent"]:
            result["DiskUtilization"] = result["disk_used_percent"]
        elif "DiskUtilization" not in result:
            result["DiskUtilization"] = []  

    return result


def get_metrics_with_comparison(
    instance_id: Optional[str] = None,      
    time_range: str = "1h",
) -> Dict[str, Any]:
    """Get current period and previous period metrics for comparison."""
    range_config = TIME_RANGES.get(time_range, TIME_RANGES["1h"])
    offset_minutes = range_config["minutes"]

    current = get_metrics(instance_id, time_range)

    # For previous period, query CloudWatch with offset time range
    if instance_id is None or instance_id == "ALL":
        instances = _get_active_instances() 
        previous = {}
        for inst in instances:
            inst_id = inst["id"]
            previous[inst_id] = {}
            for metric in EC2_METRICS + CWAGENT_METRICS:
                previous[inst_id][metric] = _get_metric_data_for_period(
                    metric, inst_id, range_config, offset_minutes
                )
    else:
        previous = {}
        for metric in EC2_METRICS + CWAGENT_METRICS:
            previous[metric] = _get_metric_data_for_period(
                metric, instance_id, range_config, offset_minutes
            )

    if instance_id is not None and instance_id != "ALL":
        previous["MemoryUtilization"] = previous.get("mem_used_percent", [])
        previous["DiskUtilization"] = previous.get("disk_used_percent", [])

    return {
        "current": current,
        "previous": previous,
        "time_range": time_range
    }


def _get_metric_data_for_period(
    metric_name: str,
    instance_id: str,
    range_config: dict,
    offset_minutes: int,
) -> List[Dict[str, Any]]:
    """Get metric data for a specific time period (previous period for comparison)."""  
    instance = _find_instance(instance_id)  
    if not instance:
        return []

    region = instance.get("region")
    if not region:
        logger.warning("Missing region for %s", instance_id)
        return []
    target_id = instance["id"]

    client = get_cloudwatch_client(region)  
    if client is None:
        return []

    now = datetime.now(timezone.utc)        
    end_time = now - timedelta(minutes=offset_minutes)
    start_time = end_time - timedelta(minutes=range_config["minutes"])
    period = range_config["period"]

    params = _build_cloudwatch_params(metric_name, target_id, start_time, end_time, period)
    return _fetch_metric_from_cloudwatch(client, params, metric_name, target_id)        


def get_instances() -> List[Dict[str, Any]]:
    """Return all managed instances with their latest real-time health from CloudWatch."""
    instances = _get_active_instances()     
    results = []

    for inst in instances:
        # Fetch key metrics for health determination
        cpu_series = get_metric_data("CPUUtilization", inst["id"])
        mem_series = get_metric_data("mem_used_percent", inst["id"])
        disk_series = get_metric_data("disk_used_percent", inst["id"])

        # Fallback to legacy metrics if CWAgent not available
        if not mem_series:
            mem_series = get_metric_data("MemoryUtilization", inst["id"])
        if not disk_series:
            disk_series = get_metric_data("DiskUtilization", inst["id"])

        latest_cpu = cpu_series[-1]["value"] if cpu_series else None
        latest_mem = mem_series[-1]["value"] if mem_series else None
        latest_disk = disk_series[-1]["value"] if disk_series else None

        if inst.get("state") != "running":
            cpu_series, mem_series, disk_series = [], [], []
            latest_cpu = latest_mem = latest_disk = None
        values = [v for v in (latest_cpu, latest_mem, latest_disk) if v is not None]
        if not values:
            status = "unknown"
        elif max(values) >= 85:
            status = "critical"
        elif max(values) >= 75:
            status = "warning"
        else:
            status = "healthy"

        # Check telemetry availability      
        telemetry_available = []
        if cpu_series: telemetry_available.append("CPU")
        if mem_series: telemetry_available.append("Memory")
        if disk_series: telemetry_available.append("Disk")

        results.append({
            "id": inst["id"],
            "name": inst.get("name", inst["id"]),
            "role": f"EC2 Instance ({inst.get('instance_type', 'unknown')})",
            "zone": inst.get("zone", ""),   
            "instance_type": inst.get("instance_type", ""),
            "status": status,
            "cpu": latest_cpu,
            "memory": latest_mem,
            "disk": latest_disk,
            "region": inst.get("region", ""),
            "state": inst.get("state", "running"),
            "private_ip": inst.get("private_ip"),
            "public_ip": inst.get("public_ip"),
            "telemetry": telemetry_available,
            "monitoring_enabled": len(telemetry_available) > 0,
        })
    return results


def check_aws_connectivity() -> Dict[str, Any]:
    """Check AWS connectivity and return detailed status."""
    try:
        sts = boto3.client("sts", config=Config(connect_timeout=5, read_timeout=5))     
        identity = sts.get_caller_identity()

        # Try to list regions to verify EC2 access
        ec2 = boto3.client("ec2", region_name="us-east-1", config=Config(connect_timeout=5, read_timeout=5))
        ec2.describe_regions(AllRegions=False)

        return {
            "connected": True,
            "account_id": identity.get("Account"),
            "user_arn": identity.get("Arn"),
            "authentication": "success",    
            "ec2_access": True,
        }
    except ClientError as e:
        error_code = e.response.get("Error", {}).get("Code", "Unknown")
        if error_code in ("InvalidClientTokenId", "SignatureDoesNotMatch", "ExpiredToken"):
            return {"connected": False, "authentication": "failed", "error": "Invalid credentials"}
        elif error_code == "AccessDenied":  
            return {"connected": False, "authentication": "success", "error": "Insufficient permissions"}
        else:
            return {"connected": False, "error": str(e)}
    except Exception as e:
        return {"connected": False, "error": str(e)}


def get_available_metrics(instance_id: str) -> Dict[str, bool]:
    """Check which metrics are available for an instance."""
    instance = _find_instance(instance_id)  
    if not instance:
        return {}

    region = instance.get("region")
    if not region:
        return {m: False for m in ALL_METRICS}
    target_id = instance["id"]
    client = get_cloudwatch_client(region)  

    if not client:
        return {m: False for m in ALL_METRICS}

    availability = {}
    end_time = datetime.now(timezone.utc)   
    start_time = end_time - timedelta(minutes=60)

    for metric in ALL_METRICS:
        try:
            params = _build_cloudwatch_params(metric, target_id, start_time, end_time, 60)
            response = client.get_metric_statistics(**params)
            availability[metric] = len(response.get("Datapoints", [])) > 0
        except Exception:
            availability[metric] = False    

    return availability