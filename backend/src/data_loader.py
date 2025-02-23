import os
import csv
import base64
import json
from functools import lru_cache
import hashlib
import asyncio
from .gtfsr_client.redis_connection import redis_connection as redis

REDIS_CACHE_KEY = "bus_stop_mapping"
REDIS_ROUTE_CACHE_KEY = "route_mapping"

naptan_file_path = os.path.join(os.path.dirname(__file__), "..", "data", "NaPTAN.csv")
route_file_path = os.path.join(os.path.dirname(__file__), "..", "data", "routes.csv")
static_file_path = os.path.join(os.path.dirname(__file__), "..", "data", "static_routes(Demo).csv")

naptan_file_hash = hashlib.sha256(naptan_file_path.encode()).hexdigest()
route_file_hash = hashlib.sha256(route_file_path.encode()).hexdigest()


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


async def atco_to_stop_name(atco):
    data = await load_stop_data()
    stop_data = data.get(atco)
    name = stop_data["CommonName"] if stop_data is not None else "Not Found"
    return name


# Creates dictionary to match stop number with ATCO code for ease of search
# Adds it to cache for ease of access & performance
async def load_busstop_atco_match():
    cached_data = await redis.get(naptan_file_hash)
    if cached_data:
        return eval(base64.b64decode(cached_data).decode())

    try:
        with open(naptan_file_path, mode="r", encoding="utf-8") as file:
            reader = csv.reader(file)
            next(reader)  # Skip first header row
            # Adjust here if more info from CSV is needed (ie coordinates etc)
            mapping = {row[1]: row[0] for row in reader if len(row) >= 2}
            print("Loaded Bus Stop Mapping from CSV:")
            await redis.set(naptan_file_hash, base64.b64encode(str(mapping).encode()))
            print("Loaded CSV into cache")
            return mapping
    except FileNotFoundError:
        print(f"Error: The file {naptan_file_path} was not found.")
        return {}


# Takes in bus stop as input and returns corresponding atco code
async def get_atco_code(bus_stop):
    cached_data = await redis.get(naptan_file_hash)
    if cached_data:
        # Convert cached data to dictionary
        mapping = eval(base64.b64decode(cached_data).decode())
        return mapping.get(bus_stop, "Not Found")

    # If not cached, load the data from the CSV file and cache it
    mapping = await load_busstop_atco_match()
    return mapping.get(bus_stop, "Not Found")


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
                route_long_name = row[3] # Fourth column is route_long_name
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

# Takes in route number as input and returns corresponding code & start/endpoints
async def get_route_info(route_id):
    # Check if data is already cached in Redis
    cached_data = await redis.get(route_file_hash)
    if cached_data:
        mappings = eval(base64.b64decode(cached_data).decode())
        route_short_name_to_id = mappings["mapping_short"]
        route_short_name_to_long_name = mappings["mapping_long"]
        return {
            "route_id": route_short_name_to_id.get(route_id, "Not Found"),
            "route_long_name": route_short_name_to_long_name.get(route_id, "Not Found"),
        }
        
    # If not cached, load the data from the CSV file and cache it
    mappings = await load_route_data()
    route_short_name_to_id = mappings["mapping_short"]
    route_short_name_to_long_name = mappings["mapping_long"]
    return {
            "route_id": route_short_name_to_id.get(route_id, "Not Found"),
            "route_long_name": route_short_name_to_long_name.get(route_id, "Not Found"),
        }
    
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