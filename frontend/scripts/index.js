// Script for stops
const fs = require('fs');

const file = fs.readFileSync('NaPTAN.csv');
const routes = file.toString().split('\n');
routes.shift();
routes.pop();

const routesData = [];

for (let i = 0; i < routes.length; i++) {
    const line = routes[i].split(',');

    const lat = parseFloat(line[11]);
    const lon = parseFloat(line[12]);
    if (lat > 53.65 || lat < 52.75 || lon < -6.56 || lon > -5.955) continue;

    const atco = line[0];
    const plateCode = line[1];
    const name = line[2];
    const road = line[7]
    if (line[19] !== 'active') continue;

    const route = line[1];
    const title = line[0];
    routesData.push({atco, plateCode, name, road});
}

fs.writeFileSync('stops.json', JSON.stringify(routesData));


// Script for routes
// const fs = require('fs');

// const file = fs.readFileSync('routes2.csv');
// const routes = file.toString().split('\n');
// routes.shift();

// const routesData = [];

// for (let i = 0; i < routes.length; i++) {
//     const line = routes[i].split(',');
//     line.shift();
//     line.shift();
//     line.pop();

//     if (line[0] == 'rail') continue;

//     const route = line[1];
//     const title = line[0];
//     routesData.push({route, title});
// }

// fs.writeFileSync('routes.json', JSON.stringify(routesData));


// First old script
// const fs = require('fs');

// const file = fs.readFileSync('routes.csv');
// const routes = file.toString().split('\n');
// routes.shift();

// const routesData = [];

// for (let i = 0; i < routes.length; i++) {
//     const line = routes[i].split(',');
//     const route = line[2];
//     line.shift();
//     line.shift();
//     line.shift();
//     line.pop();
//     line.pop();
//     line.pop();
//     line.pop();
//     line.pop();

//     let title = line.join('');
//     title = title.replace(/"/g, "");
//     console.log(title)
//     routesData.push({route, title});
// }

// fs.writeFileSync('routes.json', JSON.stringify(routesData));