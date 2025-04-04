import API_URL from '@/constants/API_URL'

export const getRoute = async (routeNo: string, direction?: number, time?: Date): Promise<Timetable | Error> => {
    if (!direction) direction = 0;
    if (!time) time = new Date()
    const res = await fetch(`http://${API_URL}/api/routes/${routeNo}?direction_id=${direction}&current_time=${time.toISOString()}`
    );
    const r = await res.json();
    try {
        const data = formatResponse(r);
        return data;
    } catch (e) {
        console.log(e);
        console.log(r);
        return new Error('Couldn\'t get route')
    }
}

const formatResponse = (data: ApiReturn): Timetable | Error => {
    try {
        let ret: Timetable = {} as Timetable;
        ret.name = data.route_long_name;
        ret.id = data.route_id;
        ret.source = data.trips[0].stops[0].common_name;
        ret.destination = data.trips[0].stops[data.trips[0].stops.length - 1].common_name;
        ret.trips = data.trips.map(trip => {
            const stops = trip.stops.map(stop => {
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
        // console.log(e);
        return new Error('Error with api');
    }
}

export type Timetable = {
    name: string,
    source: string,
    destination: string,
    id: string,
    trips: Trip[]
}

export type Trip = {
    startTime: Date,
    id: string,
    stops: Stop[],
}

export type Stop = {
    name: string,
    delay: number,
    expectedTime: Date,
    relationship: string,
    id: string,
    seq: number,
    lat: number,
    long: number
}

type ApiReturn = {
    destination: string,
    direction_id: string,
    route_id: string,
    route_long_name: string,
    trips: {
        start_time: string,
        trip_id: string,
        stops: {
            arrival_delay: number,
            arrival_time: string,
            common_name: string,
            depature_delay: number,
            depature_time: string,
            latitude: number,
            longitude: number,
            schedule_relationship: string,
            stop_id: string,
            stop_sequence: number
        }[]
    }[],
}