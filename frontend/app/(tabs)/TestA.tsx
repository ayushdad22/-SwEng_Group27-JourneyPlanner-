import React, { useEffect, useState } from "react";

interface BusStop {
  PlateCode: number;
  Latitude: number;
  Longitude: number;
}

interface Stop{
  //stop_id": stop_id, "stop_code": stop_code, "routes": stops_data
  StopID: number;
  StopCode: number;
  Routes: String
}

// const BusStops: React.FC = () => {
//   const [busStops, setBusStops] = useState<BusStop[]>([]);
//   const [stops, setStops] = useState<Stop[]>([]);
//   const [error, setError] = useState<string | null>(null);

//   const fetchBusStops = async () => {
//     try {
//       //const response = await fetch("http://localhost:8000/api/stop_locations");
//       const response = await fetch("http://localhost:8000/api/stop_locations");

//       if (!response.ok) {
//         throw new Error(`HTTP error! Status: ${response.status}`);
//       }
//       const data: BusStop[] = await response.json();
//       console.table(data);
//       setBusStops(data);
//     } catch (err: any) {
//       setError(err.message);
//       console.error("Error fetching bus stops:", err);
//     }

//   };

  const Stops: React.FC = () => {
    const [stops, setStops] = useState<Stop[]>([]);
    const [error, setError] = useState<string | null>(null);
  
    const fetchStops = async () => {
      try {
        //const response = await fetch("http://localhost:8000/api/stop_locations");
        const response = await fetch("http://localhost:8000/api/stops/1666");
  
        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }
        const data: Stop[] = await response.json();
        console.table(data);
        setStops(data);
      } catch (err: any) {
        setError(err.message);
        console.error("Error fetching bus stops:", err);
      }
  
    };







  useEffect(() => {
    fetchStops();
  }, []);
};




export default Stops;

