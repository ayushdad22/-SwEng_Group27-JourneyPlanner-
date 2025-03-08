import base64
import csv
import json
import os
import sqlite3
from functools import lru_cache
import hashlib
import asyncio
from .connections import redis

REDIS_CACHE_KEY = "bus_stop_mapping"
REDIS_ROUTE_CACHE_KEY = "route_mapping"

DB_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "data.db")
_db = sqlite3.connect(DB_PATH)

naptan_file_path = os.path.join(os.path.dirname(__file__), "..", "data", "NaPTAN.csv")
route_file_path = os.path.join(os.path.dirname(__file__), "..", "data", "routes.csv")
static_file_path = os.path.join(
    os.path.dirname(__file__), "..", "data", "static_routes(Demo).csv"
)

naptan_file_hash = hashlib.sha256(naptan_file_path.encode()).hexdigest()
route_file_hash = hashlib.sha256(route_file_path.encode()).hexdigest()


# Given an ATCO code, finds a stop's name.
async def atco_to_stop_name(atco):
    cur = _db.cursor()
    res = cur.execute("SELECT stop_name FROM stops WHERE stop_id = ?", (atco,))
    result = res.fetchone()
    result = result[0] if result else None
    return result


# Takes in bus stop plate code as input and returns corresponding atco code
async def plate_code_to_atco(stop_code):
    cur = _db.cursor()
    res = cur.execute("SELECT stop_id FROM stops WHERE stop_code = ?", (stop_code,))
    result = res.fetchone()
    result = result[0] if result else None
    return result


# Takes in route number as input and returns corresponding code & start/endpoints
async def get_route_info(route_id):
    cur = _db.cursor()
    res = cur.execute(
        "SELECT DISTINCT route_id, route_long_name FROM routes WHERE route_id = ?",
        (route_id,),
    )
    result = res.fetchone()
    if result:
        return {"route_id": result[0], "route_long_name": result[1]}
    return {"route_id": "Not Found", "route_long_name": "Not Found"}


# Returns a dict of stop atco codes and their corresponding map locations
async def get_all_stop_locations():
    cur = _db.cursor()
    res = cur.execute("SELECT stop_id, stop_code, stop_lat, stop_lon FROM stops")
    result = res.fetchall()
    if result is None:
        return {}
    locations = {}
    for location in result:
        locations[location[0]] = {
            "PlateCode": location[1],
            "Latitude": location[2],
            "Longitude": location[3],
        }
    return locations


# TODO: Replace me! pre-sqlite3 code. Keeping here until routes are working.
# Creates a dictionary of ATCO codes and their corresponding data
async def load_stop_data(return_atco=None):
    key = "data." + naptan_file_hash
    cached_data = await redis.get(key)
    if cached_data:
        return (
            json.loads(cached_data)
            if return_atco is None
            else json.loads(cached_data).get(return_atco)
        )
    try:  # no cache hit so we need to load the data to cache
        with open(naptan_file_path, mode="r", encoding="utf-8") as file:
            reader = csv.reader(file)
            labels = []
            top_row = next(reader)
            for i in range(1, len(top_row)):
                labels.append(top_row[i])
            mapping = {}
            for row in reader:
                mapping[row[0]] = {}
                if len(row) >= 2:
                    for i in range(0, len(labels)):
                        mapping[row[0]][labels[i]] = row[i + 1]
            await redis.set(key, json.dumps(mapping))
            return mapping if return_atco is None else mapping.get(return_atco)
    except FileNotFoundError:
        print(f"Error: The file {naptan_file_path} was not found.")
        return {}


# Loads route data from the routes CSV file and caches it
async def load_route_data():
    # Check if data is already cached in Redis
    cached_data = await redis.get(route_file_hash)
    if cached_data:
        print("Cache hit: Loading route data from Redis cache.")
        return eval(base64.b64decode(cached_data).decode())

    try:
        with open(route_file_path, mode="r", encoding="utf-8") as file:
            reader = csv.reader(file)
            next(reader)  # Skip the header row
            mapping_short = {}
            mapping_long = {}
            for row in reader:
                route_id = row[0]  # First column is route_id
                route_short_name = row[2]  # Third column is route_short_name
                route_long_name = row[3]  # Fourth column is route_long_name
                mapping_short[route_short_name] = route_id
                mapping_long[route_short_name] = route_long_name
            mappings = {
                "mapping_short": mapping_short,
                "mapping_long": mapping_long,
            }
            await redis.set(route_file_hash, base64.b64encode(str(mappings).encode()))
            return mappings
    except FileNotFoundError:
        print(f"Error: The file {route_file_path} was not found.")
        return {}


# STATIC INFO FOR DEMO
# Loads static trip data from a CSV file and returns a dictionary
async def load_static_trip_data():
    static_trips = {}
    data = await load_stop_data()

    with open(static_file_path, mode="r", encoding="utf-8-sig") as file:
        reader = csv.DictReader(file)
        print("CSV Header:", reader.fieldnames)
        for row in reader:
            trip_id = row["trip_id"]
            stop_data = data.get(row["stop_id"])
            name = stop_data["CommonName"] if stop_data is not None else "Not Found"
            plate_code = stop_data["PlateCode"]

            stop_info = {
                "arrival_time": row["arrival_time"],
                "departure_time": row["departure_time"],
                "stop_id": row["stop_id"],
                "stop_number": plate_code,
                "common_name": name,
                "stop_sequence": int(row["stop_sequence"]),
                "stop_headsign": row["stop_headsign"],
            }
            if trip_id not in static_trips:
                static_trips[trip_id] = []
            static_trips[trip_id].append(stop_info)
    return static_trips
