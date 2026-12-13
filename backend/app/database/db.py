import json
import os
import sqlite3
from datetime import datetime, timedelta, timezone

DB_PATH = os.path.join(os.path.dirname(__file__), "nexora.db")


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    with get_db() as conn:
        cursor = conn.cursor()

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS incidents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                instance_id TEXT DEFAULT 'i-09a8b7c6d5e4f002',
                metric TEXT NOT NULL,
                value REAL NOT NULL,
                threshold REAL NOT NULL,
                severity TEXT NOT NULL,
                status TEXT NOT NULL,
                message TEXT NOT NULL,
                created_at TEXT NOT NULL,
                resolved_at TEXT
            )
        """)

        # Migration: ensure instance_id column exists
        cursor.execute("PRAGMA table_info(incidents)")
        existing_cols = [row[1] for row in cursor.fetchall()]
        if "instance_id" not in existing_cols:
            cursor.execute("ALTER TABLE incidents ADD COLUMN instance_id TEXT DEFAULT 'i-09a8b7c6d5e4f002'")

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS timeline_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                incident_id INTEGER NOT NULL,
                event_type TEXT NOT NULL,
                title TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                details TEXT NOT NULL DEFAULT '{}',
                FOREIGN KEY (incident_id) REFERENCES incidents (id) ON DELETE CASCADE
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS process_snapshots (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                incident_id INTEGER NOT NULL,
                captured_at TEXT NOT NULL,
                capture_reason TEXT NOT NULL DEFAULT 'THRESHOLD_BREACH',
                collection_status TEXT NOT NULL DEFAULT 'COMPLETED',
                metric_value REAL NOT NULL,
                threshold REAL NOT NULL,
                process_data TEXT NOT NULL DEFAULT '{}',
                FOREIGN KEY (incident_id) REFERENCES incidents (id) ON DELETE CASCADE
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS remediation_audits (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                incident_id INTEGER NOT NULL,
                action TEXT NOT NULL,
                mode TEXT NOT NULL DEFAULT 'DRY_RUN',
                result TEXT NOT NULL DEFAULT 'SUCCESS',
                executed INTEGER NOT NULL DEFAULT 0,
                message TEXT,
                created_at TEXT NOT NULL,
                FOREIGN KEY (incident_id) REFERENCES incidents (id) ON DELETE CASCADE
            )
        """)

        # EC2 Instances table for dynamic discovery
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS ec2_instances (
                id TEXT PRIMARY KEY,
                name TEXT,
                region TEXT NOT NULL,
                zone TEXT NOT NULL,
                instance_type TEXT NOT NULL,
                state TEXT NOT NULL,
                private_ip TEXT,
                public_ip TEXT,
                platform TEXT,
                architecture TEXT,
                launch_time TEXT,
                vpc_id TEXT,
                subnet_id TEXT,
                security_groups TEXT,
                tags TEXT,
                discovered_at TEXT NOT NULL,
                last_seen_at TEXT NOT NULL,
                is_active INTEGER NOT NULL DEFAULT 1
            )
        """)

        conn.commit()

        # Seed initial data if table is empty
        cursor.execute("SELECT COUNT(*) FROM incidents")
        if cursor.fetchone()[0] == 0:
            seed_initial_data(cursor)
            conn.commit()


def seed_initial_data(cursor):
    now = datetime.now(timezone.utc)
    t_open = (now - timedelta(minutes=15)).isoformat()
    t_resolved_1 = (now - timedelta(hours=2)).isoformat()
    t_res_end_1 = (now - timedelta(hours=1, minutes=45)).isoformat()
    t_resolved_2 = (now - timedelta(hours=6)).isoformat()
    t_res_end_2 = (now - timedelta(hours=5, minutes=30)).isoformat()

    # 1. Active CPU incident
    cursor.execute("""
        INSERT INTO incidents (metric, value, threshold, severity, status, message, created_at, resolved_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        "CPUUtilization",
        91.4,
        80.0,
        "critical",
        "OPEN",
        "EC2 instance CPU sustained above 90% for > 5 consecutive minutes.",
        t_open,
        None,
    ))
    inc1_id = cursor.lastrowid

    # 2. Resolved Memory incident
    cursor.execute("""
        INSERT INTO incidents (metric, value, threshold, severity, status, message, created_at, resolved_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        "MemoryUtilization",
        88.2,
        80.0,
        "high",
        "RESOLVED",
        "High memory pressure detected on primary worker pod.",
        t_resolved_1,
        t_res_end_1,
    ))
    inc2_id = cursor.lastrowid

    # 3. Resolved Disk incident
    cursor.execute("""
        INSERT INTO incidents (metric, value, threshold, severity, status, message, created_at, resolved_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        "DiskUtilization",
        86.7,
        85.0,
        "medium",
        "RESOLVED",
        "Root volume storage capacity exceeded 85% safety baseline.",
        t_resolved_2,
        t_res_end_2,
    ))
    inc3_id = cursor.lastrowid

    # Seed timeline events for Incident 1
    events_inc1 = [
        ("DETECTION", "CPU Threshold Breached", t_open, {
            "metric": "CPUUtilization", "value": 91.4, "threshold": 80.0,
            "severity": "critical", "message": "CloudWatch alarm triggered: high utilization."
        }),
        ("DIAGNOSIS", "Process Snapshot Captured", (now - timedelta(minutes=14)).isoformat(), {
            "snapshot_id": 1, "capture_reason": "THRESHOLD_BREACH",
            "collection_status": "COMPLETED", "message": "Host agent collected top 10 running tasks."
        }),
    ]
    for ev_type, title, ts, details in events_inc1:
        cursor.execute("""
            INSERT INTO timeline_events (incident_id, event_type, title, timestamp, details)
            VALUES (?, ?, ?, ?, ?)
        """, (inc1_id, ev_type, title, ts, json.dumps(details)))

    # Seed process snapshot for Incident 1
    snap_data = {
        "message": "Top resource-consuming processes captured at peak utilization.",
        "processes": [
            {"command": "python worker_pipeline.py --batch-size=128", "pid": 4821, "cpu_percent": 68.4, "memory_percent": 12.1},
            {"command": "node /opt/nexora/stream-processor.js", "pid": 3209, "cpu_percent": 18.2, "memory_percent": 8.5},
            {"command": "postgres: worker process db_nexora", "pid": 1104, "cpu_percent": 4.1, "memory_percent": 16.3},
            {"command": "systemd-journald", "pid": 589, "cpu_percent": 0.7, "memory_percent": 1.2},
        ]
    }
    cursor.execute("""
        INSERT INTO process_snapshots (incident_id, captured_at, capture_reason, collection_status, metric_value, threshold, process_data)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (inc1_id, (now - timedelta(minutes=14)).isoformat(), "THRESHOLD_BREACH", "COMPLETED", 91.4, 80.0, json.dumps(snap_data)))

    # Seed timeline events for Incident 2
    events_inc2 = [
        ("DETECTION", "Memory Pressure Warning", t_resolved_1, {
            "metric": "MemoryUtilization", "value": 88.2, "threshold": 80.0, "severity": "high"
        }),
        ("REMEDIATION", "Remediation Suggested", (now - timedelta(hours=1, minutes=55)).isoformat(), {
            "action": "Restart Node Stream Processor", "mode": "DRY_RUN", "executed": False, "result": "RECOMMENDED"
        }),
        ("RECOVERY", "Memory Metric Normalized", t_res_end_1, {
            "metric": "MemoryUtilization", "value": 44.5, "threshold": 80.0, "message": "Utilization subsided below baseline."
        }),
    ]
    for ev_type, title, ts, details in events_inc2:
        cursor.execute("""
            INSERT INTO timeline_events (incident_id, event_type, title, timestamp, details)
            VALUES (?, ?, ?, ?, ?)
        """, (inc2_id, ev_type, title, ts, json.dumps(details)))

    # Seed remediation audit for Incident 2
    cursor.execute("""
        INSERT INTO remediation_audits (incident_id, action, mode, result, executed, message, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (
        inc2_id,
        "Restart Node Stream Processor",
        "DRY_RUN",
        "SUCCESS",
        0,
        "Dry-run recommendation created. Manual approval was queued.",
        (now - timedelta(hours=1, minutes=55)).isoformat(),
    ))


# EC2 Instance database operations
def upsert_ec2_instance(instance_data):
    """Insert or update an EC2 instance in the database."""
    with get_db() as conn:
        cursor = conn.cursor()
        now = datetime.now(timezone.utc).isoformat()
        
        cursor.execute("""
            INSERT INTO ec2_instances (
                id, name, region, zone, instance_type, state, private_ip, public_ip,
                platform, architecture, launch_time, vpc_id, subnet_id, security_groups,
                tags, discovered_at, last_seen_at, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                name=excluded.name,
                region=excluded.region,
                zone=excluded.zone,
                instance_type=excluded.instance_type,
                state=excluded.state,
                private_ip=excluded.private_ip,
                public_ip=excluded.public_ip,
                platform=excluded.platform,
                architecture=excluded.architecture,
                launch_time=excluded.launch_time,
                vpc_id=excluded.vpc_id,
                subnet_id=excluded.subnet_id,
                security_groups=excluded.security_groups,
                tags=excluded.tags,
                last_seen_at=excluded.last_seen_at,
                is_active=excluded.is_active
        """, (
            instance_data["id"],
            instance_data.get("name"),
            instance_data["region"],
            instance_data["zone"],
            instance_data["instance_type"],
            instance_data["state"],
            instance_data.get("private_ip"),
            instance_data.get("public_ip"),
            instance_data.get("platform"),
            instance_data.get("architecture"),
            instance_data.get("launch_time"),
            instance_data.get("vpc_id"),
            instance_data.get("subnet_id"),
            instance_data.get("security_groups"),
            instance_data.get("tags"),
            instance_data.get("discovered_at", now),
            now,
            instance_data.get("is_active", 1),
        ))
        conn.commit()


def get_ec2_instances(include_inactive=False):
    """Get all EC2 instances from the database."""
    with get_db() as conn:
        cursor = conn.cursor()
        if include_inactive:
            cursor.execute("SELECT * FROM ec2_instances ORDER BY name")
        else:
            cursor.execute("SELECT * FROM ec2_instances WHERE is_active = 1 ORDER BY name")
        return [dict(row) for row in cursor.fetchall()]


def get_ec2_instance(instance_id):
    """Get a specific EC2 instance by ID."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM ec2_instances WHERE id = ?", (instance_id,))
        row = cursor.fetchone()
        return dict(row) if row else None


def mark_ec2_instance_inactive(instance_id):
    """Mark an EC2 instance as inactive (terminated)."""
    with get_db() as conn:
        cursor = conn.cursor()
        now = datetime.now(timezone.utc).isoformat()
        cursor.execute("UPDATE ec2_instances SET is_active = 0, last_seen_at = ? WHERE id = ?", (now, instance_id))
        conn.commit()
