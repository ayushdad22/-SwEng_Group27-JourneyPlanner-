// import React, { useEffect, useState } from "react";

// interface Stop {
//   PlateCode: string;
//   Latitude: number;
//   Longitude: number;
// }

// const Stops: React.FC = () => {
//   const [stops, setStops] = useState<Stop[]>([]);
//   const [loading, setLoading] = useState<boolean>(true);
//   const [error, setError] = useState<string | null>(null);

//   useEffect(() => {
//     const fetchStops = async () => {
//       try {
//         const response = await fetch("http://127.0.0.1:8000/api/getAllStopLocations");

//         if (!response.ok) {
//           throw new Error(`HTTP error! Status: ${response.status}`);
//         }

//         const stopsData = await response.json();
//         setStops(Object.values(stopsData)); // Convert dictionary to array
//         setLoading(false);
//       } catch (error) {
//         setError("Failed to fetch stop locations");
//         console.error("Error fetching data:", error);
//         setLoading(false);
//       }
//     };

//     fetchStops();
//   }, []);

//   if (loading) return <p>Loading stop locations...</p>;
//   if (error) return <p style={{ color: "red" }}>{error}</p>;

//   return (
//     <div>
//       <h2>Bus Stops</h2>
//       <ul>
//         {stops.map((stop, index) => (
//           <li key={index}>
//             <strong>Plate Code:</strong> {stop.PlateCode} <br />
//             <strong>Latitude:</strong> {stop.Latitude} <br />
//             <strong>Longitude:</strong> {stop.Longitude}
//           </li>
//         ))}
//       </ul>
//     </div>
//   );
// };

// export default Stops;
