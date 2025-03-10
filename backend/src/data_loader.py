import csv
import base64
import csv
import json
import os
import sqlite3
from functools import lru_cache
import hashlib
import logging

DB_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "transport_data.db")
_db = sqlite3.connect(DB_PATH)

# DB_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "data.db")
DB_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "transport_data.db")
_db = sqlite3.connect(DB_PATH)

naptan_file_path = os.path.join(os.path.dirname(__file__), "..", "data", "NaPTAN.csv")
route_file_path = os.path.join(os.path.dirname(__file__), "..", "data", "routes.csv")
trip_file_path = os.path.join(os.path.dirname(__file__), "..", "data", "trips.csv")
static_file_path = os.path.join(
    os.path.dirname(__file__), "..", "data", "stop_times.txt"
)
db_file_path = os.path.join(os.path.dirname(__file__), "..", "data", "stop_times(Dublin_Bus).db")
naptan_file_hash = hashlib.sha256(naptan_file_path.encode()).hexdigest()
route_file_hash = hashlib.sha256(route_file_path.encode()).hexdigest()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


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

import sqlite3

async def get_route_info(route_short_name: str) -> dict:
    cursor = _db.cursor()

    # Query the routes table for the given route_short_name
    cursor.execute(
        """
        SELECT route_id, route_long_name
        FROM routes
        WHERE route_short_name = ?
        """,
        (route_short_name,),
    )
    result = cursor.fetchone()  # Fetch the first matching row

    if result:
        # Return the route_id and route_long_name as a dictionary
        return {
            "route_id": result[0],
            "route_long_name": result[1],
        }
    else:
        # Return None if no matching route is found
        return None
 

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
        return {}"""
    return {}  # TODO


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


# Returns a dict of the route_id and long name corresponding to given route number
async def get_route_info(route_short_name: str, direction_id: int) -> dict:
    cursor = _db.cursor()

    # Query the routes table for the given route_short_name
    cursor.execute(
        """
        SELECT route_id, route_long_name
        FROM routes
        WHERE route_short_name = ?
        """,
        (route_short_name,),
    )
    result = cursor.fetchone()

    if result:
        route_id, route_long_name = result
        return {}

# DATABASE FUNCTIONS

# Function to translate stop_times.txt to database equivalent
# To be used when NTA updates their information
def process_stop_times_to_db():
    cursor = _db.cursor()
    batch_size = 1000  # Number of rows to insert in a single transaction
    batch = []
    
    if not (os.path.isfile(static_file_path)):
        print("Please add 'stop_times.txt' to the data folder")
        return None 

        cursor.execute(
            """
            SELECT trip_headsign
            FROM trips
            WHERE route_id = ? AND direction_id = ?
            LIMIT 1
            """,
            (route_id, direction_id),
        )

        trip_headsign_result = cursor.fetchone()

        if trip_headsign_result:
            trip_headsign = trip_headsign_result[0]

            # Use the trip_headsign as the route_long_name for the specified direction
            return {
                "route_id": route_id,
                "route_long_name": route_long_name,
                "destination": trip_headsign,
            }

    # Return None if no matching route is found
    return None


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


# DATABASE FUNCTIONS


# Function to translate stop_times.txt to database equivalent
# To be used when NTA updates their information
def process_stop_times_to_db():
    cursor = _db.cursor()
    batch_size = 1000  # Number of rows to insert in a single transaction
    batch = []

    if not (os.path.isfile(static_file_path)):
        print("Please add 'stop_times.txt' to the data folder")
        return None

    with open(static_file_path, "r", encoding="utf-8") as file:
        reader = csv.reader(file)
        next(reader)  # Skip the header row
        for line_number, row in enumerate(reader, start=1):
            if len(row) != 6:
                print(f"Skipping line {line_number}: {row}")
                continue

            (
                trip_id,
                arrival_time,
                departure_time,
                stop_id,
                stop_sequence,
                stop_headsign,
            ) = row
            stop_sequence = int(stop_sequence)

            # Add to batch
            batch.append(
                (
                    trip_id,
                    arrival_time,
                    departure_time,
                    stop_id,
                    stop_sequence,
                    stop_headsign,
                )
            )

            # Insert batch into the database
            if len(batch) >= batch_size:
                cursor.executemany(
                    "INSERT OR REPLACE INTO stop_times (trip_id, stop_id, arrival_time, departure_time, stop_sequence, stop_headsign) VALUES (?, ?, ?, ?, ?, ?)",
                    batch,
                )
                _db.commit()
                batch = []

        # Insert any remaining rows in the batch
        if batch:
            cursor.executemany(
                "INSERT OR REPLACE INTO stop_times (trip_id, stop_id, arrival_time, departure_time, stop_sequence, stop_headsign) VALUES (?, ?, ?, ?, ?, ?)",
                batch,
            )
            _db.commit()
    print("stop_times.txt data sucessfully added to database")


# Function to process the NaPTAN.csv file and insert data into table
# To be used when NTA updates their information
def process_stops_to_db():
    cursor = _db.cursor()
    if not (os.path.isfile(naptan_file_path)):
        print("Please add 'NaPTAN.csv' to the data folder")
        return None

    with open(naptan_file_path, mode="r", encoding="utf-8") as file:
        reader = csv.reader(file)
        next(reader)  # Skip the header row

        # Process each row in the CSV file
        for row in reader:
            if len(row) >= 14:  # Ensure the row has enough columns
                stop_id = row[0].strip()
                common_name = row[2].strip()
                latitude = row[11].strip()
                longitude = row[12].strip()

                # Insert data into table
                cursor.execute(
                    "INSERT OR REPLACE INTO stop_details (stop_id, common_name, latitude, longitude) VALUES (?, ?, ?, ?)",
                    (stop_id, common_name, latitude, longitude),
                )

    _db.commit()
    print("NaPTAN.csv data successfully inserted into the database.")


    print("CSV data successfully inserted into the database.")
    
# Function to process the routes.csv file and insert data into table
# To be used when NTA updates their information
def process_routes_to_db():
    cursor = _db.cursor()
    if not os.path.isfile(route_file_path):
        print("Error: 'routes.csv' not found in the specified path.")
        return

    # Create a new routes table with a PRIMARY KEY on route_id
    cursor.execute("DROP TABLE IF EXISTS routes;")
    cursor.execute(
        """
        CREATE TABLE routes (
            route_id TEXT PRIMARY KEY,  -- Ensures route_id is unique
            agency_id TEXT,
            route_short_name TEXT,
            route_long_name TEXT,
            route_type TEXT
        );
        """
    )

    with open(route_file_path, mode="r", encoding="utf-8") as file:
        reader = csv.reader(file)
        next(reader)  # Skip the header row

        # Process each row in the CSV file
        for row in reader:
            if len(row) >= 9:  # Ensure the row has enough columns
                route_id = row[0].strip()
                agency_id = row[1].strip()
                route_short_name = row[2].strip()
                route_long_name = row[3].strip()
                route_type = row[5].strip()

                # Insert data into the table
                cursor.execute(
                    """
                    INSERT INTO routes (route_id, agency_id, route_short_name, route_long_name, route_type)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (
                        route_id,
                        agency_id,
                        route_short_name,
                        route_long_name,
                        route_type,
                    ),
                )
        # Commit the transaction
        _db.commit()
        print("routes.csv data successfully inserted into the database.")


# Function to process the trips.csv file and insert data into table
# To be used when NTA updates their information
def process_trips_to_db():
    cursor = _db.cursor()
    if not os.path.isfile(trip_file_path):
        print("Error: 'trips.csv' not found in the specified path.")
        return

    # Create a new routes table with a PRIMARY KEY on route_id
    cursor.execute("DROP TABLE IF EXISTS trips;")
    cursor.execute(
        """
        CREATE TABLE trips (
            route_id TEXT, 
            service_id TEXT,
            trip_id TEXT PRIMARY KEY,  -- Ensures route_id is unique
            trip_headsign TEXT,
            trip_short_name TEXT,
            direction_id TEXT,
            block_id TEXT,
            shape_id TEXT
            direction TEXT
        );
        """
    )

    with open(trip_file_path, mode="r", encoding="utf-8") as file:
        reader = csv.reader(file)
        next(reader)  # Skip the header row

        # Process each row in the CSV file
        for row in reader:
            if len(row) >= 8:  # Ensure the row has enough columns
                route_id = row[0]
                service_id = row[1]
                trip_id = row[2]
                trip_headsign = row[3]
                trip_short_name = row[4]
                direction_id = row[5]
                block_id = row[6]
                shape_id = row[7]

                # Insert data into the table
                cursor.execute(
                    """
                    INSERT INTO trips (route_id, service_id, trip_id, trip_headsign, trip_short_name, direction_id, block_id, shape_id, direction)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        route_id,
                        service_id,
                        trip_id,
                        trip_headsign,
                        trip_short_name,
                        direction_id,
                        block_id,
                        shape_id,
                        None,
                    ),
                )
        # Commit the transaction
        _db.commit()
        print("trips.csv data successfully inserted into the database.")


def config_db(_db):
    cursor = _db.cursor()
    cursor.execute("PRAGMA journal_mode = WAL;")
    cursor.execute("PRAGMA cache_size = 10000;")
    cursor.execute("PRAGMA temp_store = MEMORY;")
    cursor.execute("ANALYZE;")


# TODO: Fix functionality
def calculate_direction():
    cursor = _db.cursor()
    # Fetch all trips
    cursor.execute("SELECT trip_id FROM trips")
    trips = cursor.fetchall()

    for trip in trips:
        trip_id = trip[0]
        logger.debug(trip_id)
        # Fetch the first and last stops for the trip
        cursor.execute(
            """
            SELECT st.stop_id, sd.latitude, st.stop_sequence
            FROM stop_times st
            JOIN stop_details sd ON st.stop_id = sd.stop_id
            WHERE st.trip_id = ?
            ORDER BY st.stop_sequence ASC;
            """,
            (trip_id,),
        )
        stops = cursor.fetchall()

        if not stops or len(stops) < 2:
            continue  # Skip if no stops or only one stop

        first_stop, last_stop = stops[0], stops[-1]
        logger.debug(first_stop, last_stop)
        direction = "south" if first_stop[1] > last_stop[1] else "north"

        # Update the trip with the direction
        cursor.execute(
            "UPDATE trip SET direction = ? WHERE trip_id = ?",
            (direction, trip_id),
        )

    # Commit the changes
    _db.commit()
            if trip_id not in static_trips:
                static_trips[trip_id] = []
            static_trips[trip_id].append(stop_info)
    return static_trips
