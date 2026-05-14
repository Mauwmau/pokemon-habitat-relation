// const pokelocation = {
//   tentacool: ['route 1', 'route 2', 'route 3', 'route 41'],
//   tentacruel: ['route 41', 'route 50', 'victory road'],
//   magikarp: ['route 1', 'route 2', 'route 3'],
//   gyarados: ['route 50', 'victory road'],
//   poliwag: ['route 3'],
// }

// const location = {
//   'route 41': ['tentacruel', 'tentacool'],
//   'route 1': ['magikarp', 'tentacool'],
//   'route 2': ['magikarp', 'tentacool'],
//   'route 3': ['magikarp', 'tentacool', 'poliwag'],
//   'route 50': ['tentacruel', 'gyarados'],
//   'victory road': ['tentacruel', 'gyarados'],
// }

import { log } from "node:console";
import { createWriteStream, createReadStream } from "node:fs";

async function fetchPokemonName(id) {
  const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`)
  const pokemonJson = await response.json()
  const { name } = pokemonJson
  return name
}

async function fetchPokemonLocations(id) {
  const reponse = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}/encounters`)
  const locationsJson = await reponse.json()
  const locationsArray = Object.values(locationsJson)
  const locationAreasArray = locationsArray.map((location) => {
    const { name } = location['location_area']
    return name
  })
  return locationAreasArray;
}

async function fetchPokemonAndItsLocations(pokemonId) {
  const pokemonName = await fetchPokemonName(pokemonId)
  const locationList = await fetchPokemonLocations(pokemonId)
  return { pokemonName, locationList }
}

function structureToCSV(pokemonStructure) {
  const writeStream = createWriteStream('poke-locations.csv', 'utf-8')

  pokemonStructure.forEach((value, key) => {
    const lineToWrite = [key, ...value].join(',') + '\n';
    writeStream.write(lineToWrite, 'utf-8')
  })

  writeStream.end()
}

function retrieveDataAndStore() {
  const lastPokemon = 493
  const batchPerInterval = 15
  const intervalInMs = 1000
  let fetchedPokemonCount = 0

  const pokemonData = new Map()

  const myInterval = setInterval(async () => {
    const batchSize = (fetchedPokemonCount + batchPerInterval > lastPokemon) ? (lastPokemon - fetchedPokemonCount) : batchPerInterval
    if (fetchedPokemonCount < lastPokemon) {
      let fetchers = []
      for (let index = 1; index <= batchSize; index++) {
        fetchers.push(fetchPokemonAndItsLocations(fetchedPokemonCount + index))
      }

      try {
        const results = await Promise.all(fetchers)
        results.forEach((result) => {
          const { pokemonName, locationList } = result
          pokemonData.set(pokemonName, locationList)
          fetchedPokemonCount++
        })
        console.log(results)
      } catch (error) {
        clearInterval(myInterval)
        throw new Error(error)
      }
    } else {
      clearInterval(myInterval)
      structureToCSV(pokemonData)
    }
  }, intervalInMs)
}

function readDataCSV() {
  return new Promise((resolve, reject) => {
    let data = ''
    const readStream = createReadStream('poke-locations.csv', 'utf-8')
    readStream.on('data', (chunk) => {
      data += chunk
    })
    readStream.on('end', () => {
      console.log("Finished reading CSV file")
      resolve(data)
    })
    readStream.on('error', (err) => {
      reject(err)
    })
  })
}

async function getPokemonLocation() {
  const pokemonAndLocations = new Map()

  try {
    const data = await readDataCSV()
    const linesArray = data.split('\n')
    const lines = linesArray.map((line) => line.split(','))
    lines.forEach(line => {
      const pokemon = line.shift()
      pokemonAndLocations.set(pokemon, line)
    })
  } catch (err) {
      console.error(err);
  } finally {
    // console.log(pokemonAndLocations);
  }

  return pokemonAndLocations
}

function createLocationsMap(pokemonLocationsStructure){
  const locations = new Map()

  pokemonLocationsStructure.forEach((value, key)=>{
    const locationList = value
    locationList.forEach((location)=>{
      const pokemonsToInsert = locations.has(location) ? locations.get(location) : []
      pokemonsToInsert.push(key)
      locations.set(location, pokemonsToInsert)
    })
  })

  return locations
}

// Get a list of pokemon and where to find them
const pokemonLocations = await getPokemonLocation()

// Get a list of areas and the pokemon avaliable there
const locationsPokemon = createLocationsMap(pokemonLocations)

console.log(locationsPokemon.get('kanto-route-25-area'))