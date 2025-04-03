// Script for stops
// const fs = require('fs');

// const file = fs.readFileSync('NaPTAN.csv');
// const routes = file.toString().split('\n');
// routes.shift();
// routes.pop();

// const routesData = [];

// for (let i = 0; i < routes.length; i++) {
//     const line = routes[i].split(',');

//     const lat = parseFloat(line[11]);
//     const lon = parseFloat(line[12]);
//     if (lat > 53.65 || lat < 52.75 || lon < -6.56 || lon > -5.955) continue;

//     const plateCode = line[1];
//     const name = line[2];
//     const road = line[7]
//     if (line[19] !== 'active') continue;

//     const route = line[1];
//     const title = line[0];
//     if (plateCode === '') continue;
//     routesData.push({ plateCode, name, road});
// }

// fs.writeFileSync('stops.json', JSON.stringify(routesData));
(async () => {

    const getRoute = async (routeNo, direction, time) => {
        try {

            if (!direction) direction = 0;
            if (!time) time = new Date()
            const res = await fetch(`http://127.0.0.1:8000/api/routes/${routeNo}?direction_id=${direction}&current_time=${time.toISOString()}`
            );
            const r = await res.json();
            const data = formatResponse(r);
            return data;
        } catch (e) {
            return new Error('Couldn\'t get route')
        }
    }

    const formatResponse = (data) => {
        try {
            let ret = {};
            ret.name = data.route_long_name;
            ret.id = data.route_id;
            ret.source = data.trips[0].stops[0].common_name;
            ret.destination = data.trips[0].stops[data.trips[0].stops.length - 1].common_name;
            ret.trips = data.trips.map(trip => {
                const stops = trip.stops.map(stop => {
                    // console.log(stop)
                    const arrivalTime = stop.arrival_time.split(':');
                    const hh = parseInt(arrivalTime[0]);
                    const mm = parseInt(arrivalTime[1]);
                    const ss = parseInt(arrivalTime[2]);
                    const date = new Date();
                    const startTimeObj = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hh, mm, ss)
                    return {
                        name: stop.common_name,
                        delay: stop.arrival_delay,
                        expectedTime: startTimeObj,
                        relationship: stop.schedule_relationship.toString(),
                        id: stop.stop_id,
                        seq: stop.stop_sequence,
                        lat: stop.latitude,
                        long: stop.longitude
                    }
                })
                const startTime = trip.start_time.split(':');
                const hh = parseInt(startTime[0]);
                const mm = parseInt(startTime[1]);
                const ss = parseInt(startTime[2]);
                const date = new Date();
                const startTimeObj = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hh, mm, ss)

                return {
                    startTime: startTimeObj,
                    id: trip.trip_id,
                    stops
                }
            })
            return ret;
        } catch (e) {
            console.log(data)
            // console.log(e);
            return new Error('Error with api');
        }
    }

    // Script for routes
    const fs = require('fs');

    let file = fs.readFileSync('routes2.csv');
    let routes = file.toString().split('\n');
    routes.shift();

    let routesData = [];

    for (let i = 0; i < routes.length; i++) {
        const line = routes[i].split(',');
        line.shift();
        line.shift();
        line.pop();

        if (line[0] == 'rail') continue;

        const title = line[0];
        const route = line[1];

        routesData.push({ route, title });
    }


    const stop_ids = [];
    console.log(routesData.length);
    const sleep = (milliseconds) => {
        return new Promise(resolve => setTimeout(resolve, milliseconds))
    }

    let i = 0;
    while (i < routesData.length) {
        let route;
        try {
            console.log(`Trying ${routesData[i].title}`)
            route = await getRoute(routesData[i].title);
            // console.log(route);
            for (const trip of route.trips) {
                for (const stop of trip.stops) {
                    stop_ids.push(stop.id);
                    // console.log(stop.id)
                }
            }

            console.log(`${i + 1} / ${routesData.length}`)
            await sleep(1000);
            i++;
        } catch (e) {
            console.log(e);
            console.log(route)
            console.log('fuck')
            await sleep(5000);
            i++;
        }
    }

    fs.writeFileSync('allowstopsAtco.json', JSON.stringify([...new Set(stop_ids)]))

    fs.writeFileSync('routes.json', JSON.stringify(routesData));

    // Script for stops

    file = fs.readFileSync('NaPTAN.csv');
    routes = file.toString().split('\n');
    routes.shift();
    routes.pop();

    routesData = [];

    for (let i = 0; i < routes.length; i++) {
        const line = routes[i].split(',');
        if (!stop_ids.includes(line[0])) { console.log('skipped'); continue; }

        const plateCode = line[1];
        const name = line[2];
        const road = line[7]
        if (line[19] !== 'active') continue;

        if (plateCode === '') continue;
        routesData.push({ plateCode, name, road });
    }

    fs.writeFileSync('stops.json', JSON.stringify(routesData));
})();
