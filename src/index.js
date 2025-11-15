import "./styles.css";
import L from "leaflet";
import { Chart } from "frappe-charts";
import html2canvas from "html2canvas";

const generateMapButton = document.getElementById("generateMapButton");
const generateEmploymentMapButton = document.getElementById(
  "generateEmploymentMapButton"
);
const savePieChartButton = document.getElementById("savePieChartButton");
const saveLineChartButton = document.getElementById("saveLineChartButton");
const saveMapButton = document.getElementById("saveMapButton");
const yearSelect = document.getElementById("year-select");
const yearSelectEmployment = document.getElementById("year-select-employment");
const messageContainer = document.getElementById("messageContainer");
const pieChartContainer = document.getElementById("pieChart");
const lineChartContainer = document.getElementById("lineChart");
const mapImageContainer = document.getElementById("map");

let geoJsonLayer = L.geoJSON();

let isDataFetched = false;

let isClickProcessing = false;

let map = L.map("map", {
  minZoom: -3
});

const partyColors = {
  "02": "#0B31A5", // KOK - Blue
  "04": "#F64F5C", // SDP - Red
  "01": "#026645", // KESK - Green
  "05": "#99E472", // VIHR - Light green
  "03": "#FFD700", // PS - Gold
  "06": "#7D0033", // VAS - Dark red
  "07": "#FCB714", // RKP - Yellow
  "08": "#B6B0FF" // KD - Purple
};

const partyNames = {
  "02": "KOK", // KOK - Blue
  "04": "SDP", // SDP - Red
  "01": "KESK", // KESK - Green
  "05": "VIHR", // VIHR - Light green
  "03": "PS", // PS - Gold
  "06": "VAS", // VAS - Dark red
  "07": "RKP", // RKP - Yellow
  "08": "KD" // KD - Purple
};

let municipalElectionDataJSON = null;
let municipalPopulationDataJSON = null;
let municipalEmploymentDataJSON = null;
//let swedishMunicipalPopulationDataJSON = null;

const fetchMapData = async () => {
  const url =
    "https://geo.stat.fi/geoserver/wfs?service=WFS&version=2.0.0&request=GetFeature&typeName=tilastointialueet:kunta4500k&outputFormat=json&srsName=EPSG:4326";
  const dataResponse = await fetch(url);
  const data = await dataResponse.json();
  //console.log(data);
  //console.log("Number of features in GeoJSON data:", data.features.length);
  return data;
};

const fetchSwedishMapData = async () => {
  //Thanks to okfse on github :)!!
  const url =
    "https://raw.githubusercontent.com/okfse/sweden-geojson/master/swedish_municipalities.geojson";

  const dataResponse = await fetch(url);
  const data = await dataResponse.json();
  return data;
};

const fetchNorwegianMapData = async () => {
  //Thanks to pbencze on github :)!!
  const url =
    "https://raw.githubusercontent.com/datasett/maps/master/norway/data/counties_2018_m_geojson.json";

  const dataResponse = await fetch(url);
  const data = await dataResponse.json();
  return data;
};

const initMap = async (data) => {
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 10,
    attribution: "© OpenStreetMap"
  }).addTo(map);

  if (municipalElectionDataJSON) {
    geoJsonLayer = L.geoJSON(data, {
      style: function (feature) {
        //console.log(feature);
        const municipalityID = feature.properties.kunta;
        const electionResults = getMunicipalElectionResults(municipalityID);
        let winner = null;
        let color;
        for (const result of electionResults) {
          if (result.isWinner === true) {
            winner = result.key;
            color = partyColors[result.key];
          }
        }
        if (!winner) {
          color = "#998F85";
        }
        return {
          weight: 2,
          fillColor: color,
          fillOpacity: 0.7,
          color: "black"
        };
      },
      onEachFeature: onEachFeature
    }).addTo(map);
  } else {
    geoJsonLayer = L.geoJSON(data, {
      onEachFeature: onEachFeature,
      style: {
        weight: 2
      }
    }).addTo(map);
  }

  map.fitBounds(geoJsonLayer.getBounds());
};

const initEmploymentMap = (data) => {
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 10,
    attribution: "© OpenStreetMap"
  }).addTo(map);

  geoJsonLayer = L.geoJSON(data, {
    onEachFeature: onEachFeatureEmployment,
    style: {
      weight: 2
    }
  }).addTo(map);
};

const initSwedishMap = async (data) => {
  const swedenMunicipalitiesLayer = L.geoJSON(data, {
    onEachFeature: onEachFeatureSwedishMunicipality,
    style: {
      fillColor: "green",
      fillOpacity: 0.3,
      color: "green",
      weight: 1
    }
  });

  map.addLayer(swedenMunicipalitiesLayer);
};

const initNorwegianMap = async (data) => {
  const norwayMunicipalitiesLayer = L.geoJSON(data, {
    onEachFeature: onEachFeatureNorwegianMunicipality,
    style: {
      fillColor: "#DAA520",
      fillOpacity: 0.3,
      color: "#DAA520",
      weight: 1
    }
  });

  map.addLayer(norwayMunicipalitiesLayer);
};

const getMunicipalElectionResults = (municipalityID) => {
  //console.log("THis is the municipality ID:", municipalityID);
  const data = municipalElectionDataJSON.dimension.Alue.category.label;
  let indexData = municipalElectionDataJSON.dimension.Alue.category.index;
  //console.log(indexData, "This is the index data");

  indexData = Object.values(indexData);
  //console.log(indexData, "This is the new data");

  //console.log("This is the Alajärvi answer:", municipalElectionDataJSON.value[304*8])

  //THIS WAS WAY TOO DIFFICULT!
  //Why are are the arrays in this dumb order??? Why can't they be in the same
  //order as in the municipalElectionDataJSON.value ???
  //Why does municipalElectionDataJSON.dimension.Alue.category.label; start with 303???
  //AND WHY DOESN'T STAT.FI HAVE THE ELECTION WINNERS ON A READY MADE TABLE?????

  //console.log(data);
  const labels = Object.values(data);
  let electionData = null;
  let largestPartyKey = null;
  let largestPartyValue = -1;

  for (const item of labels) {
    if (item.startsWith(municipalityID)) {
      //console.log(item, "this is the item");
      let index = labels.indexOf(item);

      //console.log(index + "is the og index");
      index = indexData[index];
      //console.log(index + "is the next index");
      index = index * 8;
      //we do this because we have 8 parties per municipality
      //console.log("Index:", index);
      electionData = [
        { key: "02", value: municipalElectionDataJSON.value[index] }, //KOK
        { key: "04", value: municipalElectionDataJSON.value[index + 1] }, //SDP
        { key: "01", value: municipalElectionDataJSON.value[index + 2] }, //KESK
        { key: "05", value: municipalElectionDataJSON.value[index + 3] }, //VIHR
        { key: "03", value: municipalElectionDataJSON.value[index + 4] }, //PS
        { key: "06", value: municipalElectionDataJSON.value[index + 5] }, //VAS
        { key: "07", value: municipalElectionDataJSON.value[index + 6] }, //RKP
        { key: "08", value: municipalElectionDataJSON.value[index + 7] } //KD
      ];
      // Finding the party with the largest value
      for (const partyData of electionData) {
        const partyValue = partyData.value;

        if (partyValue > largestPartyValue) {
          largestPartyValue = partyValue;
          largestPartyKey = partyData.key;
        }
      }
    }
  }

  // Adding the winner's information to electionData
  for (const partyData of electionData) {
    //We also check if there was an election (partyData.value is not null). If no then winner=undefined
    if (partyData.key === largestPartyKey && partyData.value != null) {
      partyData.isWinner = true;
    } else {
      partyData.isWinner = false;
    }
  }

  //console.log("Largest Party Key:", largestPartyKey);
  //console.log("Largest Party Value:", largestPartyValue);
  /*console.log(
    "Winner:",
    electionData.find((partyData) => partyData.isWinner)
  );*/

  //console.log(electionData);

  return electionData;
};

const fetchMunicipalElectionData = async (year) => {
  //We make the query for municipal elections data and return the json data
  const jsonQuery = {
    query: [
      {
        code: "Vuosi",
        selection: {
          filter: "item",
          values: [year]
        }
      },
      {
        code: "Puolue",
        selection: {
          filter: "item",
          values: ["02", "04", "01", "05", "03", "06", "07", "08"]
        }
      },
      {
        code: "Puolueiden kannatus",
        selection: {
          filter: "item",
          values: ["Sar2"]
        }
      }
    ],
    response: {
      format: "json-stat2"
    }
  };

  //old url:
  //const url = "https://statfin.stat.fi:443/PxWeb/api/v1/en/StatFin/kvaa/020_kvaa_2017_tau_102.px";
  const url = "https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin_Passiivi/kvaa/020_kvaa_2017_tau_102.px"
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(jsonQuery)
  });
  if (!response.ok) {
    console.log("RESPONSE NOT OK!!!");
    return;
  }
  const dataJSON = await response.json();
  //console.log(dataJSON);

  return dataJSON;
};
const fetchEmploymentData = async (selectedYear) => {
  //url for the website:
  //https://pxdata.stat.fi/PxWeb/pxweb/fi/StatFin/StatFin__tyokay/statfin_tyokay_pxt_115b.px/table/tableViewLayout1/
  //Query is really long even though I selected all municipalities
  const jsonQuery = {
    query: [
      {
        code: "Alue",
        selection: {
          filter: "item",
          values: [
            "SSS",
            "KU020",
            "KU005",
            "KU009",
            "KU010",
            "KU016",
            "KU018",
            "KU019",
            "KU035",
            "KU043",
            "KU046",
            "KU047",
            "KU049",
            "KU050",
            "KU051",
            "KU052",
            "KU060",
            "KU061",
            "KU062",
            "KU065",
            "KU069",
            "KU071",
            "KU072",
            "KU074",
            "KU075",
            "KU076",
            "KU077",
            "KU078",
            "KU079",
            "KU081",
            "KU082",
            "KU086",
            "KU111",
            "KU090",
            "KU091",
            "KU097",
            "KU098",
            "KU102",
            "KU103",
            "KU105",
            "KU106",
            "KU108",
            "KU109",
            "KU139",
            "KU140",
            "KU142",
            "KU143",
            "KU145",
            "KU146",
            "KU153",
            "KU148",
            "KU149",
            "KU151",
            "KU152",
            "KU598",
            "KU165",
            "KU167",
            "KU169",
            "KU170",
            "KU171",
            "KU172",
            "KU176",
            "KU177",
            "KU178",
            "KU179",
            "KU181",
            "KU182",
            "KU186",
            "KU202",
            "KU204",
            "KU205",
            "KU208",
            "KU211",
            "KU213",
            "KU214",
            "KU216",
            "KU217",
            "KU218",
            "KU224",
            "KU226",
            "KU230",
            "KU231",
            "KU232",
            "KU233",
            "KU235",
            "KU236",
            "KU239",
            "KU240",
            "KU320",
            "KU241",
            "KU244",
            "KU245",
            "KU249",
            "KU250",
            "KU322",
            "KU256",
            "KU257",
            "KU260",
            "KU261",
            "KU263",
            "KU265",
            "KU271",
            "KU272",
            "KU273",
            "KU275",
            "KU276",
            "KU499",
            "KU280",
            "KU284",
            "KU285",
            "KU286",
            "KU287",
            "KU288",
            "KU290",
            "KU291",
            "KU295",
            "KU297",
            "KU300",
            "KU301",
            "KU304",
            "KU305",
            "KU312",
            "KU316",
            "KU317",
            "KU318",
            "KU398",
            "KU399",
            "KU400",
            "KU407",
            "KU402",
            "KU403",
            "KU405",
            "KU408",
            "KU440",
            "KU410",
            "KU416",
            "KU417",
            "KU418",
            "KU420",
            "KU421",
            "KU422",
            "KU423",
            "KU425",
            "KU426",
            "KU444",
            "KU430",
            "KU433",
            "KU434",
            "KU435",
            "KU436",
            "KU438",
            "KU441",
            "KU475",
            "KU478",
            "KU480",
            "KU481",
            "KU483",
            "KU484",
            "KU489",
            "KU491",
            "KU494",
            "KU495",
            "KU498",
            "KU500",
            "KU503",
            "KU504",
            "KU505",
            "KU508",
            "KU507",
            "KU529",
            "KU531",
            "KU535",
            "KU536",
            "KU538",
            "KU541",
            "KU543",
            "KU893",
            "KU545",
            "KU560",
            "KU561",
            "KU562",
            "KU563",
            "KU564",
            "KU309",
            "KU576",
            "KU577",
            "KU578",
            "KU445",
            "KU580",
            "KU581",
            "KU599",
            "KU583",
            "KU854",
            "KU584",
            "KU588",
            "KU592",
            "KU593",
            "KU595",
            "KU601",
            "KU604",
            "KU607",
            "KU608",
            "KU609",
            "KU611",
            "KU638",
            "KU614",
            "KU615",
            "KU616",
            "KU619",
            "KU620",
            "KU623",
            "KU624",
            "KU625",
            "KU626",
            "KU630",
            "KU631",
            "KU635",
            "KU636",
            "KU678",
            "KU710",
            "KU680",
            "KU681",
            "KU683",
            "KU684",
            "KU686",
            "KU687",
            "KU689",
            "KU691",
            "KU694",
            "KU697",
            "KU698",
            "KU700",
            "KU702",
            "KU704",
            "KU707",
            "KU729",
            "KU732",
            "KU734",
            "KU736",
            "KU790",
            "KU738",
            "KU739",
            "KU740",
            "KU742",
            "KU743",
            "KU746",
            "KU747",
            "KU748",
            "KU791",
            "KU749",
            "KU751",
            "KU753",
            "KU755",
            "KU758",
            "KU759",
            "KU761",
            "KU762",
            "KU765",
            "KU766",
            "KU768",
            "KU771",
            "KU777",
            "KU778",
            "KU781",
            "KU783",
            "KU831",
            "KU832",
            "KU833",
            "KU834",
            "KU837",
            "KU844",
            "KU845",
            "KU846",
            "KU848",
            "KU849",
            "KU850",
            "KU851",
            "KU853",
            "KU857",
            "KU858",
            "KU859",
            "KU886",
            "KU887",
            "KU889",
            "KU890",
            "KU892",
            "KU895",
            "KU785",
            "KU905",
            "KU908",
            "KU092",
            "KU915",
            "KU918",
            "KU921",
            "KU922",
            "KU924",
            "KU925",
            "KU927",
            "KU931",
            "KU934",
            "KU935",
            "KU936",
            "KU941",
            "KU946",
            "KU976",
            "KU977",
            "KU980",
            "KU981",
            "KU989",
            "KU992"
          ]
        }
      },
      {
        code: "Pääasiallinen toiminta",
        selection: {
          filter: "item",
          values: ["SSS", "11+12", "11", "12"]
        }
      },
      {
        code: "Sukupuoli",
        selection: {
          filter: "item",
          values: ["SSS"]
        }
      },
      {
        code: "Ikä",
        selection: {
          filter: "item",
          values: ["SSS"]
        }
      },
      {
        code: "Vuosi",
        selection: {
          filter: "item",
          values: [selectedYear]
        }
      }
    ],
    response: {
      format: "json-stat2"
    }
  };
  //old url:
  //const url = "https://statfin.stat.fi:443/PxWeb/api/v1/en/StatFin/tyokay/statfin_tyokay_pxt_115b.px";
  const url = "https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/tyokay/statfin_tyokay_pxt_115b.px"
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(jsonQuery)
  });
  if (!response.ok) {
    console.log("EMPLOYMENT DATA RESPONSE NOT OK!!!");
    return;
  }
  const dataJSON = await response.json();
  //console.log(dataJSON);

  return dataJSON;
};

const fetchAllMunicipalVotesData = async (municipalityID) => {
  //We make the query for municipal elections data and return the json data
  //We get every municipality's votes for every year for every party

  const municipalityApiIndexID = await getApiIndexNumber(municipalityID);
  console.log(municipalityApiIndexID);

  const jsonQuery = {
    query: [
      {
        code: "Alue",
        selection: {
          filter: "item",
          values: [municipalityApiIndexID]
        }
      },
      {
        code: "Puolue",
        selection: {
          filter: "item",
          values: ["02", "04", "01", "05", "03", "06", "07", "08"]
        }
      },
      {
        code: "Puolueiden kannatus",
        selection: {
          filter: "item",
          values: ["Sar1"]
        }
      }
    ],
    response: {
      format: "json-stat2"
    }
  };

  //old url:
  //const url ="https://statfin.stat.fi:443/PxWeb/api/v1/en/StatFin/kvaa/020_kvaa_2017_tau_102.px";
  const url = "https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin_Passiivi/kvaa/020_kvaa_2017_tau_102.px"
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(jsonQuery)
  });
  if (!response.ok) {
    console.log("RESPONSE FOR ALL MUNICIPAL VOTES NOT OK!!!");
    return;
  }
  const dataJSON = await response.json();

  return dataJSON;
};

const fetchMunicipalityPopulationData = async () => {
  //url for the website:
  //https://pxdata.stat.fi/PxWeb/pxweb/fi/StatFin/StatFin__vamuu/statfin_vamuu_pxt_11lj.px/table/tableViewLayout1/

  //We get the most up to date value, 2025M09
  //The query is really long even though I selected all municipalities
  const jsonQuery = {
    "query": [
      {
        "code": "Kuukausi",
        "selection": {
          "filter": "item",
          "values": [
            "2025M09"
          ]
        }
      },
      {
        "code": "Alue",
        "selection": {
          "filter": "item",
          "values": [
            "SSS",
            "KU020",
            "KU005",
            "KU009",
            "KU010",
            "KU016",
            "KU018",
            "KU019",
            "KU035",
            "KU043",
            "KU046",
            "KU047",
            "KU049",
            "KU050",
            "KU051",
            "KU052",
            "KU060",
            "KU061",
            "KU062",
            "KU065",
            "KU069",
            "KU071",
            "KU072",
            "KU074",
            "KU075",
            "KU076",
            "KU077",
            "KU078",
            "KU079",
            "KU081",
            "KU082",
            "KU086",
            "KU111",
            "KU090",
            "KU091",
            "KU097",
            "KU098",
            "KU102",
            "KU103",
            "KU105",
            "KU106",
            "KU108",
            "KU109",
            "KU139",
            "KU140",
            "KU142",
            "KU143",
            "KU145",
            "KU146",
            "KU153",
            "KU148",
            "KU149",
            "KU151",
            "KU152",
            "KU165",
            "KU167",
            "KU169",
            "KU170",
            "KU171",
            "KU172",
            "KU176",
            "KU177",
            "KU178",
            "KU179",
            "KU181",
            "KU182",
            "KU186",
            "KU202",
            "KU204",
            "KU205",
            "KU208",
            "KU211",
            "KU213",
            "KU214",
            "KU216",
            "KU217",
            "KU218",
            "KU224",
            "KU226",
            "KU230",
            "KU231",
            "KU232",
            "KU233",
            "KU235",
            "KU236",
            "KU239",
            "KU240",
            "KU320",
            "KU241",
            "KU322",
            "KU244",
            "KU245",
            "KU249",
            "KU250",
            "KU256",
            "KU257",
            "KU260",
            "KU261",
            "KU263",
            "KU265",
            "KU271",
            "KU272",
            "KU273",
            "KU275",
            "KU276",
            "KU280",
            "KU284",
            "KU285",
            "KU286",
            "KU287",
            "KU288",
            "KU290",
            "KU291",
            "KU295",
            "KU297",
            "KU300",
            "KU301",
            "KU304",
            "KU305",
            "KU312",
            "KU316",
            "KU317",
            "KU318",
            "KU398",
            "KU399",
            "KU400",
            "KU407",
            "KU402",
            "KU403",
            "KU405",
            "KU408",
            "KU410",
            "KU416",
            "KU417",
            "KU418",
            "KU420",
            "KU421",
            "KU422",
            "KU423",
            "KU425",
            "KU426",
            "KU444",
            "KU430",
            "KU433",
            "KU434",
            "KU435",
            "KU436",
            "KU438",
            "KU440",
            "KU441",
            "KU475",
            "KU478",
            "KU480",
            "KU481",
            "KU483",
            "KU484",
            "KU489",
            "KU491",
            "KU494",
            "KU495",
            "KU498",
            "KU499",
            "KU500",
            "KU503",
            "KU504",
            "KU505",
            "KU508",
            "KU507",
            "KU529",
            "KU531",
            "KU535",
            "KU536",
            "KU538",
            "KU541",
            "KU543",
            "KU545",
            "KU560",
            "KU561",
            "KU562",
            "KU563",
            "KU564",
            "KU309",
            "KU576",
            "KU577",
            "KU578",
            "KU445",
            "KU580",
            "KU581",
            "KU599",
            "KU583",
            "KU854",
            "KU584",
            "KU592",
            "KU593",
            "KU595",
            "KU598",
            "KU601",
            "KU604",
            "KU607",
            "KU608",
            "KU609",
            "KU611",
            "KU638",
            "KU614",
            "KU615",
            "KU616",
            "KU619",
            "KU620",
            "KU623",
            "KU624",
            "KU625",
            "KU626",
            "KU630",
            "KU631",
            "KU635",
            "KU636",
            "KU678",
            "KU710",
            "KU680",
            "KU681",
            "KU683",
            "KU684",
            "KU686",
            "KU687",
            "KU689",
            "KU691",
            "KU694",
            "KU697",
            "KU698",
            "KU700",
            "KU702",
            "KU704",
            "KU707",
            "KU729",
            "KU732",
            "KU734",
            "KU736",
            "KU790",
            "KU738",
            "KU739",
            "KU740",
            "KU742",
            "KU743",
            "KU746",
            "KU747",
            "KU748",
            "KU791",
            "KU749",
            "KU751",
            "KU753",
            "KU755",
            "KU758",
            "KU759",
            "KU761",
            "KU762",
            "KU765",
            "KU766",
            "KU768",
            "KU771",
            "KU777",
            "KU778",
            "KU781",
            "KU783",
            "KU831",
            "KU832",
            "KU833",
            "KU834",
            "KU837",
            "KU844",
            "KU845",
            "KU846",
            "KU848",
            "KU849",
            "KU850",
            "KU851",
            "KU853",
            "KU857",
            "KU858",
            "KU859",
            "KU886",
            "KU887",
            "KU889",
            "KU890",
            "KU892",
            "KU893",
            "KU895",
            "KU785",
            "KU905",
            "KU908",
            "KU092",
            "KU915",
            "KU918",
            "KU921",
            "KU922",
            "KU924",
            "KU925",
            "KU927",
            "KU931",
            "KU934",
            "KU935",
            "KU936",
            "KU941",
            "KU946",
            "KU976",
            "KU977",
            "KU980",
            "KU981",
            "KU989",
            "KU992"
          ]
        }
      },
      {
        "code": "Sukupuoli",
        "selection": {
          "filter": "item",
          "values": [
            "SSS",
            "1",
            "2"
          ]
        }
      },
      {
        "code": "Ikä",
        "selection": {
          "filter": "item",
          "values": [
            "SSS"
          ]
        }
      }
    ],
    "response": {
      "format": "json-stat2"
    }
  };

  //old url:
  //const url = "https://statfin.stat.fi:443/PxWeb/api/v1/en/StatFin/vamuu/statfin_vamuu_pxt_11lj.px";
  const url = "https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/vamuu/statfin_vamuu_pxt_11lj.px";
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(jsonQuery)
  });
  if (!response.ok) {
    console.log("RESPONSE FOR MUNICIPALITY POPULATION DATA NOT OK!!!");
    return;
  }
  const dataJSON = await response.json();

  console.log(dataJSON);

  return dataJSON;
};

const fetchSwedishMunicipalityPopulationData = async () => {
  //year is 2022
  const jsonQuery = {
    query: [
      {
        code: "Kon",
        selection: {
          filter: "item",
          values: ["1", "2", "1+2"]
        }
      },
      {
        code: "ContentsCode",
        selection: {
          filter: "item",
          values: ["AM0106B3"]
        }
      },
      {
        code: "Tid",
        selection: {
          filter: "item",
          values: ["2022"]
        }
      }
    ],
    response: {
      format: "px"
    }
  };

  const url =
    "https://api.scb.se/OV0104/v1/doris/sv/ssd/START/BE/BE0101/BE0101A/BefolkningNy";
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(jsonQuery)
  });
  if (!response.ok) {
    console.log("RESPONSE FOR SWEDISH MUNICIPALITY POPULATION DATA NOT OK!!!");
    return;
  }
  const dataJSON = await response.json();

  console.log(dataJSON);

  return dataJSON;
};

const onEachFeatureSwedishMunicipality = (feature, layer) => {
  //console.log(feature);
  layer.bindPopup(
    `<ul>
      <b>Municipality: ${feature.properties.kom_namn}</b>
      <li>id: ${feature.properties.id}</li>
    </ul>`
  );

  layer.bindTooltip(feature.properties.kom_namn);
};

const onEachFeatureNorwegianMunicipality = (feature, layer) => {
  layer.bindPopup(
    `<ul>
      <b>Municipality: ${feature.properties.navn}</b>
      <li>id: ${feature.properties.kommunenummer}</li>
    </ul>`
  );

  layer.bindTooltip(feature.properties.navn);
};

const onEachFeature = (feature, layer) => {
  //Getting population data for each municipality

  //console.log(municipalElectionDataJSON);
  const municipalitiesArray = Object.values(
    municipalPopulationDataJSON.dimension.Alue.category.label
  );
  const municipalityName = feature.properties.nimi; //we get the Finnish name because of the data structure

  const index = municipalitiesArray.indexOf(municipalityName) * 3; //*3 Because we have also male and female pop. data

  const population = municipalPopulationDataJSON.value[index];
  const males = municipalPopulationDataJSON.value[index + 1];
  const females = municipalPopulationDataJSON.value[index + 2];

  //console.log(feature);
  layer.bindPopup(
    `<ul>
      <b>Municipality: ${feature.properties.name}</b>
      <li>Population (as of 09.2025): ${population}</li>
      <li>Males: ${males}</li>
      <li>Females: ${females}</li>
    </ul>`
  );

  layer.bindTooltip(feature.properties.name);
};

const onEachFeatureEmployment = (feature, layer) => {
  const municipalitiesArray = Object.values(
    municipalEmploymentDataJSON.dimension.Alue.category.label
  );
  const municipalityName = feature.properties.nimi;

  const index = municipalitiesArray.indexOf(municipalityName) * 4;

  const population = municipalEmploymentDataJSON.value[index];
  const labourForce = municipalEmploymentDataJSON.value[index + 1];
  const employed = municipalEmploymentDataJSON.value[index + 2];
  const unemployed = municipalEmploymentDataJSON.value[index + 3];

  const unemploymentRate = (unemployed / labourForce) * 100;

  // Lets do different colors for different unemployment rates
  let fillColor;
  if (unemploymentRate < 8) {
    fillColor = "green"; // Low=green
  } else if (unemploymentRate < 11) {
    fillColor = "yellow"; // Medium=yellow
  } else {
    fillColor = "red"; // High=red
  }

  layer.setStyle({
    fillColor: fillColor,
    fillOpacity: 0.7,
    color: "black",
    weight: 2
  });

  layer.bindPopup(
    `<ul>
      <b>Municipality: ${feature.properties.name}</b>
      <li>Population: ${population}</li>
      <li>Labour force: ${labourForce}</li>
      <li>Employed: ${employed}</li>
      <li>Unemployment rate: ${unemploymentRate.toFixed(1)}%</li>
    </ul>`
  );

  layer.bindTooltip(feature.properties.name);
};

map.getContainer().addEventListener("mouseup", async (event) => {
  if (isClickProcessing) {
    return;
  }
  isClickProcessing = true;

  // Checking if the geoJsonLayer is still present on the map
  if (!map.hasLayer(geoJsonLayer)) {
    console.log("geoJsonLayer has been removed, skipping interaction.");
    isClickProcessing = false;
    return;
  }

  const latlng = map.mouseEventToLatLng(event);
  // Finding clicked feature from the GeoJSON layer
  //This was stupid hard too, and it only is because of small municipalities
  //like Kauniainen because without this it would just think you clicked Espoo
  let clickedFeature = null;
  geoJsonLayer.eachLayer((layer) => {
    if (layer instanceof L.Polygon || layer instanceof L.MultiPolygon) {
      if (layer.getBounds().contains(latlng)) {
        clickedFeature = layer;
      }
    }
  });

  if (!isDataFetched && clickedFeature !== null) {
    createElectionsLineChart(clickedFeature.feature.properties.kunta);
    messageContainer.innerHTML =
      "<p>Generate the municipal elections map if you want to see a pie chart of the election data for that year.</p>";
    isClickProcessing = false;
    return;
  }

  if (clickedFeature && municipalElectionDataJSON != null) {
    const municipalityID = clickedFeature.feature.properties.kunta;
    //console.log("Clicked on Municipality ID:", municipalityID);
    //console.log(clickedFeature.feature.properties.name);

    const municipalityName = clickedFeature.feature.properties.name;

    const electionResults = await getMunicipalElectionResults(municipalityID);
    const hasData =
      electionResults &&
      electionResults.some((result) => result.value !== null);

    if (hasData) {
      createPieChart(electionResults, municipalityName);
      await createElectionsLineChart(municipalityID);
    } else {
      // If there was no election, shows a message instead of the chart
      pieChartContainer.innerHTML = `<p>No election data is available for ${municipalityName} in ${yearSelect.value}.</p>`;
    }
  } else {
    console.log("Clicked outside any municipality");
  }
  isClickProcessing = false;
});

const createPieChart = (electionResults, municipality) => {
  //showing the chart
  pieChartContainer.style.display = "block";
  pieChartContainer.style.display = "flex";

  // Sorting the electionResults array based on the voting precentage, so winner is first
  const electionResultsOrdered = electionResults.sort(
    (a, b) => b.value - a.value
  );

  const labels = [];
  const data = [];
  const colors = [];

  for (const result of electionResultsOrdered) {
    /*console.log(
      "hey you clicked, key is:",
      result.key,
      "and the value is:",
      result.value,
      "color is:",
      partyColors[result.key]
    );*/
    labels.push(partyNames[result.key]);
    data.push(result.value);
    colors.push(partyColors[result.key]);
  }

  pieChartContainer.innerHTML = '<div id="pieChart"></div>';

  new Chart("#pieChart", {
    title: `Municipal Election Results for ${municipality} in ${yearSelect.value} by percentage of votes.`,
    type: "pie",
    data: {
      labels: labels,
      datasets: [
        {
          name: "% of votes",
          values: data
        }
      ]
    },
    colors: colors,
    height: 300,
    tooltipOptions: {
      formatTooltipY: (value) => `${value}%` // Appending percentage sign in tooltips
    }
  });
};

const getApiIndexNumber = async (municipalityID) => {
  //Getting the ApiIndexValue with the municipality ID
  //Why was this also so damn difficult, why cant the data be more logically sorted
  if (!isDataFetched) {
    //this is just so we can get the municipalityApiIndex value later, doesnt matter what year the data is from
    municipalElectionDataJSON = await fetchMunicipalElectionData(2017);
  }

  let indexData = municipalElectionDataJSON.dimension.Alue.category.index;
  const municipalitiesWithIDs = Object.values(
    municipalElectionDataJSON.dimension.Alue.category.label
  );
  console.log(municipalitiesWithIDs, "There are the municipalities with IDs");
  let apiIndexNumber = null;

  for (const item of municipalitiesWithIDs) {
    if (item.startsWith(municipalityID)) {
      //console.log(item, "this is the item");
      let searchValue = municipalitiesWithIDs.indexOf(item);
      //console.log(searchValue);
      const indexDataArray = Object.entries(indexData);
      const apiIndexValues = indexDataArray[searchValue];
      apiIndexNumber = apiIndexValues[0];
    }
  }
  console.log(apiIndexNumber);
  return apiIndexNumber;
};

const createElectionsLineChart = async (municipalityID) => {
  //showing the chart
  lineChartContainer.style.display = "block";
  lineChartContainer.style.display = "flex";

  //Now that we have the index number, we can FINALLY get the right jsonQuery

  const votesData = await fetchAllMunicipalVotesData(municipalityID);
  console.log(votesData, "This is the votes data");

  const values = votesData.value;
  const parties = Object.values(votesData.dimension.Puolue.category.label);
  const labels = Object.values(votesData.dimension.Vuosi.category.label);

  parties.forEach((party, index) => {
    let partySupport = [];
    for (let i = 0; i < 11; i++) {
      partySupport.push(values[i * 8 + index]);
    }
    parties[index] = {
      name: party,
      values: partySupport.reverse()
    };
  });
  console.log(parties);

  const municipalityName = Object.values(
    votesData.dimension.Alue.category.label
  )[0];
  console.log(municipalityName);

  const chartData = {
    labels: labels,
    datasets: parties
  };
  const chartColors = Object.values(partyColors);
  console.log(chartData);

  lineChartContainer.innerHTML = '<div id="lineChart"></div>';

  new Chart("#lineChart", {
    title: `Municipal Election votes over the years for ${municipalityName}.`,
    data: chartData,
    type: "line",
    height: 400,
    colors: chartColors,
    lineOptions: {
      hideDots: 1
      //regionFill: 0
    }
  });
};

const saveAsPNG = (chartContainer, filename) => {
  html2canvas(chartContainer).then(function (canvas) {
    // Convert canvas to image data URL
    const imgData = canvas.toDataURL("image/png");

    // Create a temporary link element to trigger the download
    const downloadLink = document.createElement("a");
    downloadLink.href = imgData;
    downloadLink.download = filename;

    // Append the link to the document and trigger the click event
    document.body.appendChild(downloadLink);
    downloadLink.click();

    // Clean up - remove the link element
    document.body.removeChild(downloadLink);
  });
};

savePieChartButton.addEventListener("click", (event) => {
  event.preventDefault();
  const filename = "municipal_election_pie_chart.png";
  saveAsPNG(pieChartContainer, filename);
});

saveLineChartButton.addEventListener("click", (event) => {
  event.preventDefault();
  const filename = "municipal_elections_line_chart.png";
  saveAsPNG(lineChartContainer, filename);
});

saveMapButton.addEventListener("click", (event) => {
  event.preventDefault();
  const filename = "municipalities_map.png";
  saveAsPNG(mapImageContainer, filename);
});

generateMapButton.addEventListener("click", async (event) => {
  messageContainer.innerHTML = "";
  event.preventDefault(); // Prevents form submission
  const selectedYear = yearSelect.value;
  console.log(selectedYear);

  disableGenerateButton();

  municipalElectionDataJSON = await fetchMunicipalElectionData(selectedYear);

  isDataFetched = true;
  //console.log(JSON.stringify(municipalElectionDataJSON.value, null, 2)+" This is the municipal election data");

  //map.removeLayer(geoJsonLayer);
  if (map.hasLayer(geoJsonLayer)) {
    geoJsonLayer.clearLayers();
  }
  const data = await fetchMapData();

  initMap(data);

  enableGenerateButton();
});

generateEmploymentMapButton.addEventListener("click", async (event) => {
  event.preventDefault();
  const selectedYear = yearSelectEmployment.value;
  console.log(selectedYear);

  municipalEmploymentDataJSON = await fetchEmploymentData(selectedYear);

  if (map.hasLayer(geoJsonLayer)) {
    geoJsonLayer.clearLayers();
  }

  const data = await fetchMapData();

  initEmploymentMap(data);
});

//runs when page is loaded
const defaultMapLoad = async () => {
  await initMapWithData();
  //this fetch request didnt work for some reason :(
  //swedishMunicipalPopulationDataJSON = await fetchSwedishMunicipalityPopulationData();
  const swedishData = await fetchSwedishMapData();
  const norwegianData = await fetchNorwegianMapData();
  initSwedishMap(swedishData);
  initNorwegianMap(norwegianData);
};

const initMapWithData = async () => {
  const data = await fetchMapData();
  municipalPopulationDataJSON = await fetchMunicipalityPopulationData();
  initMap(data);
};

const disableGenerateButton = () => {
  generateMapButton.disabled = true;
};

const enableGenerateButton = () => {
  generateMapButton.disabled = false;
};

defaultMapLoad();
