import logging
import json
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any

import boto3
from botocore.exceptions import BotoCoreError, ClientError, NoCredentialsError

from app.database.db import get_db, upsert_ec2_instance, mark_ec2_instance_inactive, get_ec2_instances

logger = logging.getLogger("nexora.discovery")

_DISCOVERY_RUNNING = False


def get_aws_account_id():
    """Get the current AWS account ID using STS."""
    try:
        sts = boto3.client("sts")
        response = sts.get_caller_identity()
        return response.get("Account")
    except (BotoCoreError, ClientError, NoCredentialsError) as e:
        logger.error(f"Failed to get AWS account ID: {e}")
        return None


def get_enabled_regions():
    """Get all enabled AWS regions for the current account."""
    try:
        ec2 = boto3.client("ec2", region_name="us-east-1")
        response = ec2.describe_regions(AllRegions=False)
        return [r["RegionName"] for r in response.get("Regions", [])]
    except (BotoCoreError, ClientError, NoCredentialsError) as e:
        logger.error(f"Failed to get enabled regions: {e}")
        return []


def extract_instance_name(tags: List[Dict[str, str]]) -> Optional[str]:
    """Extract instance name from tags."""
    if not tags:
        return None
    for tag in tags:
        if tag.get("Key") == "Name":
            return tag.get("Value")
    return None


def extract_security_groups(instance: Dict[str, Any]) -> str:
    """Extract security group IDs as comma-separated string."""
    sgs = instance.get("SecurityGroups", [])
    return ",".join([sg["GroupId"] for sg in sgs])


def discover_instances_in_region(region: str) -> List[Dict[str, Any]]:
    """Discover all EC2 instances in a specific region."""
    discovered = []
    try:
        ec2 = boto3.client("ec2", region_name=region)
        paginator = ec2.get_paginator("describe_instances")
        
        for page in paginator.paginate():
            for reservation in page.get("Reservations", []):
                for instance in reservation.get("Instances", []):
                    instance_id = instance.get("InstanceId")
                    state = instance.get("State", {}).get("Name", "unknown")
                    
                    name = extract_instance_name(instance.get("Tags", []))
                    
                    instance_data = {
                        "id": instance_id,
                        "name": name or instance_id,
                        "region": region,
                        "zone": instance.get("Placement", {}).get("AvailabilityZone", ""),
                        "instance_type": instance.get("InstanceType", ""),
                        "state": state,
                        "private_ip": instance.get("PrivateIpAddress"),
                        "public_ip": instance.get("PublicIpAddress"),
                        "platform": instance.get("Platform"),
                        "architecture": instance.get("Architecture"),
                        "launch_time": instance.get("LaunchTime").isoformat() if instance.get("LaunchTime") else None,
                        "vpc_id": instance.get("VpcId"),
                        "subnet_id": instance.get("SubnetId"),
                        "security_groups": extract_security_groups(instance),
                        "tags": json.dumps(instance.get("Tags", [])),
                        "discovered_at": datetime.now(timezone.utc).isoformat(),
                        "is_active": 1 if state != "terminated" else 0,
                    }
                    discovered.append(instance_data)
                    
    except (BotoCoreError, ClientError, NoCredentialsError) as e:
        logger.error(f"Failed to discover instances in region {region}: {e}")
    
    return discovered


def discover_all_instances() -> Dict[str, Any]:
    """Discover EC2 instances across all enabled regions."""
    global _DISCOVERY_RUNNING
    
    if _DISCOVERY_RUNNING:
        logger.warning("Discovery already running, skipping")
        return {"status": "skipped", "reason": "already_running"}
    
    _DISCOVERY_RUNNING = True
    account_id = get_aws_account_id()
    regions = get_enabled_regions()
    
    # If we can't get account ID or regions, credentials are likely missing
    # Don't mark instances as inactive in this case
    credentials_missing = account_id is None or len(regions) == 0
    
    results = {
        "account_id": account_id,
        "regions_scanned": len(regions),
        "instances_found": 0,
        "instances_updated": 0,
        "instances_new": 0,
        "errors": [],
    }
    
    try:
        logger.info(f"Starting EC2 discovery for account {account_id} across {len(regions)} regions")
        
        existing_instances = {inst["id"]: inst for inst in get_ec2_instances(include_inactive=True)}
        current_instance_ids = set()
        
        for region in regions:
            try:
                region_instances = discover_instances_in_region(region)
                results["instances_found"] += len(region_instances)
                
                for inst_data in region_instances:
                    instance_id = inst_data["id"]
                    current_instance_ids.add(instance_id)
                    
                    if instance_id in existing_instances:
                        upsert_ec2_instance(inst_data)
                        results["instances_updated"] += 1
                    else:
                        upsert_ec2_instance(inst_data)
                        results["instances_new"] += 1
                        
            except Exception as e:
                error_msg = f"Error scanning region {region}: {str(e)}"
                logger.error(error_msg)
                results["errors"].append(error_msg)
        
        # Only mark instances as inactive if discovery actually ran successfully
        # (i.e., we have valid credentials and scanned at least one region)
        if not credentials_missing and len(regions) > 0:
            for existing_id in existing_instances:
                if existing_id not in current_instance_ids:
                    existing_state = existing_instances[existing_id]["state"]
                    if existing_state != "terminated":
                        mark_ec2_instance_inactive(existing_id)
                        logger.info(f"Marked instance {existing_id} as inactive (no longer discovered)")
        elif credentials_missing:
            logger.info("Skipping inactive marking due to missing AWS credentials")
        
        logger.info(f"Discovery complete: {results['instances_found']} found, {results['instances_new']} new, {results['instances_updated']} updated")
        
    except Exception as e:
        logger.error(f"Discovery failed: {e}")
        results["errors"].append(str(e))
    finally:
        _DISCOVERY_RUNNING = False
    
    return results


def get_discovered_instances() -> List[Dict[str, Any]]:
    """Get all discovered EC2 instances from database."""
    return get_ec2_instances()


def get_instance_for_metrics(instance_id: str) -> Optional[Dict[str, Any]]:
    """Get instance details needed for metrics fetching."""
    return get_ec2_instance(instance_id)


def get_ec2_instance(instance_id: str) -> Optional[Dict[str, Any]]:
    """Get a specific EC2 instance by ID from database."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM ec2_instances WHERE id = ?", (instance_id,))
        row = cursor.fetchone()
        return dict(row) if row else None