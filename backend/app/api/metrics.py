from typing import Optional
from fastapi import APIRouter, Query, BackgroundTasks, HTTPException
from app.services.cloudwatch_service import (
    get_metrics,
    get_instances,
    get_metrics_with_comparison,
    check_aws_connectivity,
    get_available_metrics,
)
from app.services.discovery_service import discover_all_instances, get_discovered_instances
from app.database.db import get_ec2_instance

router = APIRouter()


@router.get("/health/aws")
def aws_health():
    """Check AWS connectivity and authentication status."""
    result = check_aws_connectivity()
    if not result.get("connected"):
        raise HTTPException(status_code=503, detail=result)
    return result


@router.get("/health/telemetry")
def telemetry_health(instance_id: Optional[str] = Query(default=None)):
    """Check telemetry/metric collection health."""
    if instance_id and instance_id != "ALL":
        availability = get_available_metrics(instance_id)
        available_count = sum(1 for v in availability.values() if v)
        total_count = len(availability)
        return {
            "instance_id": instance_id,
            "metrics_available": available_count,
            "metrics_total": total_count,
            "coverage": f"{available_count}/{total_count}",
            "details": availability,
            "status": "healthy" if available_count > 0 else "no_data",
        }
    else:
        # Aggregate across all instances
        from app.services.cloudwatch_service import _get_active_instances
        instances = _get_active_instances()
        if not instances:
            return {
                "instances": 0,
                "metrics_available": 0,
                "metrics_total": 0,
                "coverage": "0/0",
                "status": "no_instances",
            }
        
        total_available = 0
        total_metrics = 0
        per_instance = {}
        
        for inst in instances:
            availability = get_available_metrics(inst["id"])
            available_count = sum(1 for v in availability.values() if v)
            total_available += available_count
            total_metrics += len(availability)
            per_instance[inst["id"]] = {
                "name": inst.get("name", inst["id"]),
                "available": available_count,
                "total": len(availability),
                "details": availability,
            }
        
        return {
            "instances": len(instances),
            "metrics_available": total_available,
            "metrics_total": total_metrics,
            "coverage": f"{total_available}/{total_metrics}",
            "per_instance": per_instance,
            "status": "healthy" if total_available > 0 else "no_data",
        }


@router.get("/metrics")
def metrics(
    instance_id: Optional[str] = Query(default=None),
    time_range: str = Query(
        default="1h",
        pattern="^(15m|30m|1h|6h|12h|24h|7d)$"
    ),
    compare: bool = Query(default=False),
):
    if compare:
        data = get_metrics_with_comparison(instance_id, time_range)
    else:
        data = get_metrics(instance_id, time_range)
    return {
        "instance_id": instance_id or "ALL",
        "time_range": time_range,
        "compare": compare,
        "metrics": data
    }


@router.get("/metrics/available")
def available_metrics(instance_id: str = Query(...)):
    """Get list of available metrics for a specific instance."""
    if instance_id == "ALL":
        raise HTTPException(status_code=400, detail="Must specify a specific instance ID")
    availability = get_available_metrics(instance_id)
    return {
        "instance_id": instance_id,
        "metrics": availability,
        "available": [k for k, v in availability.items() if v],
        "unavailable": [k for k, v in availability.items() if not v],
    }


@router.get("/instances")
def instances():
    return {
        "instances": get_instances()
    }


@router.post("/discovery/trigger")
def trigger_discovery(background_tasks: BackgroundTasks):
    """Manually trigger EC2 instance discovery."""
    background_tasks.add_task(discover_all_instances)
    return {"status": "started", "message": "Discovery triggered in background"}


@router.get("/discovery/status")
def discovery_status():
    """Get current discovered instances from database."""
    instances = get_discovered_instances()
    return {
        "instances": instances,
        "count": len(instances)
    }


@router.get("/discovery/instance/{instance_id}")
def get_discovery_instance(instance_id: str):
    """Get a specific discovered instance by ID."""
    instance = get_ec2_instance(instance_id)
    if not instance:
        raise HTTPException(status_code=404, detail="Instance not found")
    return {"instance": instance}