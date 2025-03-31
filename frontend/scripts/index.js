const fs = require('fs');

const file = fs.readFileSync('routes2.csv');
const routes = file.toString().split('\n');
routes.shift();

const routesData = [];

for (let i = 0; i < routes.length; i++) {
    const line = routes[i].split(',');
    line.shift();
    line.shift();
    line.pop();

    if (line[0] == 'rail') continue;

    const route = line[1];
    const title = line[0];
    routesData.push({route, title});
}

fs.writeFileSync('routes.json', JSON.stringify(routesData));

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