import sqlite3
from collections import defaultdict


def get_previous_trip(_db, route_id, direction_id, current_seconds):
    cursor = _db.cursor()
    try:
        cursor.execute(
            """
            SELECT trip_id, start_time
            FROM trips
            WHERE route_id = ? 
              AND direction_id = ?
              AND start_time < ?
            GROUP BY start_time
            ORDER BY start_time 
            """,
            (route_id, direction_id, current_seconds),
        )
        return cursor.fetchall()
    finally:
        cursor.close()


def get_next_trips(_db, route_id, direction_id, current_seconds):
    cursor = _db.cursor()
    try:
        cursor.execute(
            """
            SELECT trip_id, start_time
            FROM trips
            WHERE route_id = ?
              AND direction_id = ?
              AND start_time >= ?
            GROUP BY start_time  
            ORDER BY start_time
            """,
            (route_id, direction_id, current_seconds),
        )
        return cursor.fetchall()
    finally:
        cursor.close()


def fetch_stop_details(_db, trip_ids):
    cursor = _db.cursor()
    try:
        cursor.execute(
            f"""
           SELECT sd.stop_id, sd.common_name, sd.latitude, sd.longitude,
                  st.arrival_time, st.departure_time, st.stop_sequence, t.trip_id
           FROM stop_details sd
           JOIN stop_times st ON sd.stop_id = st.stop_id
           JOIN trips t ON st.trip_id = t.trip_id
           WHERE t.trip_id IN ({",".join(["?"] * len(trip_ids))})
           ORDER BY t.trip_id, st.stop_sequence
           """,
            trip_ids,
        )

        stop_details = {}
        stop_times = defaultdict(list)
        for row in cursor.fetchall():
            (
                stop_id,
                common_name,
                latitude,
                longitude,
                arrival_time,
                departure_time,
                stop_sequence,
                trip_id,
            ) = row
            if stop_id not in stop_details:
                stop_details[stop_id] = {
                    "common_name": common_name,
                    "latitude": latitude,
                    "longitude": longitude,
                }
            stop_times[trip_id].append(
                {
                    "stop_id": stop_id,
                    "arrival_time": arrival_time,
                    "departure_time": departure_time,
                    "stop_sequence": stop_sequence,
                }
            )

        return stop_details, stop_times
    finally:
        cursor.close()


def route_start_times(_db, route_id, direction_id, route_short_name):
    cursor = _db.cursor()
    try:
        cursor.execute(
            """
           SELECT DISTINCT start_time
           FROM trips
           WHERE route_id = ? AND direction_id = ?
           GROUP BY start_time
           ORDER BY start_time
           """,
            (route_id, direction_id),
        )
        # Convert seconds to HH:MM:SS format
        start_times = []
        for row in cursor.fetchall():
            seconds = row[0]
            hours = seconds // 3600
            minutes = (seconds % 3600) // 60
            seconds = seconds % 60
            start_times.append(f"{hours:02d}:{minutes:02d}:{seconds:02d}")

        return {
            "route_short_name": route_short_name,
            "direction_id": direction_id,
            "start_times": start_times,
        }
    finally:
        cursor.close


def get_next_trips_for_stop(_db, stop_id, current_seconds):
    cursor = _db.cursor()
    try:
        cursor.execute(
            """
            SELECT DISTINCT t.trip_id, t.route_id, r.route_short_name, r.route_long_name, t.direction_id, st.stop_id, st.arrival_time
            FROM trips t
            JOIN stop_times st ON t.trip_id = st.trip_id
            JOIN routes r ON t.route_id = r.route_id
            WHERE st.stop_id = ?
              AND (CAST(SUBSTR(st.arrival_time, 1, 2) AS INTEGER) * 3600 +
                   CAST(SUBSTR(st.arrival_time, 4, 2) AS INTEGER) * 60 +
                   CAST(SUBSTR(st.arrival_time, 7, 2) AS INTEGER)) >= ?
            ORDER BY st.arrival_time;
            """,
            (stop_id, current_seconds),
        )
        return cursor.fetchall()
    finally:
        cursor.close()
