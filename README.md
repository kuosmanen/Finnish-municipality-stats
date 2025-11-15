# Statistics of Municipalities

An interactive web application for visualizing Finnish municipal election and employment data using maps and charts.

## Description

With this application, the user is able to view election and employment data for Finnish municipalities. When the user first loads the site, they can click on a municipality to get a line chart of its election votes throughout the years, and that municipality’s population and gender distribution. This application takes advantage of leaflet, frappe-charts and html2canvas to create the map, charts and the ability to save them to a png. The application uses geoJson map data and statistics fetched via Api from geo.stat.fi, statfin.stat.fi and github.com (credit to okfse and pbencze, credits are in the code too). The entire application was coded in codesandbox. 

If the user wishes to see a pie chart for a municipality’s election data for a specific year, they must first generate the election map for that year. When the election map is generated, the map will show which party won which municipality on the map, and when a municipality is clicked, a pie chart will generate with the percentages of votes each party received. The pie chart shows the parties’ in order of most to least votes received. 

The user can switch to a map which shows the unemployment rates for all the municipalities in the selected year. Green is under 8%, yellow is 8-11% and red means everything above. The popup also shows that year’s population, labour force, employed people and unemployed people. 
 
If the user generates both types of maps, he or she can and switches to the employment map, they can compare how election results change with unemployment or what the unemployment was when an election took place. The users can identify trends and fluctuations in political support for each municipality. By generating both maps, users can observe potential connections between election results and unemployment rates. This way the user could think about how, for example, socio-economic factors might influence political preferences. There are lots of ways to look at the data! 

After generating a pie chart or line chart (also a map but that doesn’t work as well), the user can save that chart as a png-file. 

Although I did not get the fetch request for Swedish municipalities’ population statistics to work, you can still see the names and IDs of each of them by clicking on the map, and I also added Norway as well. 

There is also a mobile/tablet (because of tablets, the mobile site’s min-width is 1250px) version which changes the layout of the page to a stacked look so all charts and the map are easier to read even on a small screen. 

## Features

- Interactive map of Finnish, Swedish, and Norwegian municipalities
- Finnish municipal election results visualization (1976-2017)
- Finnish employment data visualization (1987-2021)
- Pie charts showing election results by party
- Line charts showing voting trends over time
- Export maps and charts as PNG images

## Technologies Used

- **Leaflet** - Interactive maps
- **Frappe Charts** - Data visualization
- **Parcel** - Build tool and development server
- **html2canvas** - Image export functionality

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

## Usage

Start the development server:
```bash
npm start
```

The application will be available at `http://localhost:1234`

## Data Sources

- Finnish municipality data from Statistics Finland (stat.fi)
- Swedish municipality data from okfse/sweden-geojson
- Norwegian municipality data from datasett/maps