import os
import csv
import base64
import json
from functools import lru_cache
import hashlib
import asyncio
from .gtfsr_client.redis_connection import redis_connection as redis

REDIS_CACHE_KEY = "bus_stop_mapping"
file_path = os.path.join(os.path.dirname(__file__), "..", "data", "NaPTAN.csv")
file_hash = hashlib.sha256(file_path.encode()).hexdigest()


# Creates a dictionary of ATCO codes and their corresponding data
async def load_stop_data(return_atco=None):
    key = "data." + file_hash
    cached_data = await redis.get(key)
    if cached_data:
        return (
            json.loads(cached_data)
            if return_atco is None
            else json.loads(cached_data).get(return_atco)
        )
    try:  # no cache hit so we need to load the data to cache
        with open(file_path, mode="r", encoding="utf-8") as file:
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
        print(f"Error: The file {file_path} was not found.")
        return {}


async def atco_to_stop_name(atco):
    data = await load_stop_data()
    stop_data = data.get(atco)
    name = stop_data["CommonName"] if stop_data is not None else "Not Found"
    return name


# Creates dictionary to match stop number with ATCO code for ease of search
# Adds it to cache for ease of access & performance
async def load_busstop_atco_match():
    cached_data = await redis.get(file_hash)
    if cached_data:
        return eval(base64.b64decode(cached_data).decode())

    try:
        with open(file_path, mode="r", encoding="utf-8") as file:
            reader = csv.reader(file)
            next(reader)  # Skip first header row
            # Adjust here if more info from CSV is needed (ie coordinates etc)
            mapping = {row[1]: row[0] for row in reader if len(row) >= 2}
            print("Loaded Bus Stop Mapping from CSV:")
            await redis.set(file_hash, base64.b64encode(str(mapping).encode()))
            print("Loaded CSV into cache")
            return mapping
    except FileNotFoundError:
        print(f"Error: The file {file_path} was not found.")
        return {}


# Takes in bus stop as input and returns corresponding atco code
async def get_atco_code(bus_stop):
    cached_data = await redis.get(file_hash)
    if cached_data:
        # Convert cached data to dictionary
        mapping = eval(base64.b64decode(cached_data).decode())
        return mapping.get(bus_stop, "Not Found")

    # If not cached, load the data from the CSV file and cache it
    mapping = await load_busstop_atco_match()
    return mapping.get(bus_stop, "Not Found")
