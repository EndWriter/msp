/**
 * Mapping des noms de pays entre le backend et TopoJSON
 * Backend → TopoJSON
 */
export const countryNameMapping = {
  // Amérique
  'United States Of America': 'United States of America',
  'Antigua And Barbuda': 'Antigua and Barbuda',
  'Saint Kitts And Nevis': 'St. Kitts and Nevis',
  'Saint Lucia': 'St. Lucia',
  'Saint Vincent And The Grenadines': 'St. Vincent and the Grenadines',
  'Trinidad And Tobago': 'Trinidad and Tobago',
  'Bosnia And Herzegovina': 'Bosnia and Herz.',
  'Dominican Republic': 'Dominican Rep.',
  
  // Afrique
  "Cote D'Ivoire": "Côte d'Ivoire",
  'Congo (Brazzaville)': 'Congo',
  'Congo (Kinshasa)': 'Dem. Rep. Congo',
  'Central African Republic': 'Central African Rep.',
  'Equatorial Guinea': 'Eq. Guinea',
  'South Sudan': 'S. Sudan',
  'Sao Tome And Principe': 'São Tomé and Principe',
  'Cabo Verde': 'Cape Verde',
  'Eswatini': 'eSwatini',
  
  // Asie
  'Burma': 'Myanmar',
  'Korea, South': 'South Korea',
  'Korea, North': 'North Korea',
  'Timor-Leste': 'Timor-Leste',
  'West Bank And Gaza': 'Palestine',
  
  // Europe
  'Czechia': 'Czechia',
  'North Macedonia': 'Macedonia',
  'Holy See': 'Vatican',
  
  // Océanie
  'Solomon Islands': 'Solomon Is.',
  'Papua New Guinea': 'Papua New Guinea',
  'New Caledonia': 'New Caledonia',
};

/**
 * Mapping TopoJSON (lowercase) → Les données en DB (lowercase)
 * Pour gérer les noms différents entre TopoJSON et les données
 */
export const topoToDataMapping = {
  'united states of america': 'united states of america',
  'united kingdom': 'united kingdom',
  'dem. rep. congo': 'dem. rep. congo',
  'congo': 'congo',
  'central african rep.': 'central african rep.',
  'eq. guinea': 'eq. guinea',
  's. sudan': 's. sudan',
  'macedonia': 'macedonia',
  'eswatini': 'eswatini',
  'côte d\'ivoire': 'côte d\'ivoire',
  'bosnia and herz.': 'bosnia and herz.',
  'dom. rep.': 'dominican rep.',
  'solomon is.': 'solomon is.',
  'são tomé and principe': 'são tomé and principe',
};

/**
 * Normalise le nom d'un pays du backend vers le format TopoJSON
 */
export const normalizeCountryNameFromBackend = (backendName) => {
  if (!backendName) return '';
  
  // Enlever le préfixe "Country_" si présent
  let cleanName = backendName.replace(/^Country_/i, '');
  
  // Si le nom a un mapping spécifique, on l'utilise
  if (countryNameMapping[cleanName]) {
    return countryNameMapping[cleanName];
  }
  
  // Sinon, on retourne le nom tel quel
  return cleanName;
};

/**
 * Normalise pour la recherche dans la Map (lowercase)
 */
export const normalizeForMapLookup = (countryName) => {
  if (!countryName) return '';
  
  const normalized = normalizeCountryNameFromBackend(countryName);
  return normalized.toLowerCase();
};

/**
 * Cherche une valeur dans la dataMap en essayant plusieurs variantes
 */
export const findCountryInMap = (topoCountryName, dataMap) => {
  if (!topoCountryName) return null;
  
  const lowerTopoName = topoCountryName.toLowerCase();
  
  // Essai 1 : recherche directe
  if (dataMap.has(lowerTopoName)) {
    return dataMap.get(lowerTopoName);
  }
  
  // Essai 2 : utiliser le mapping TopoJSON → Data
  if (topoToDataMapping[lowerTopoName]) {
    const mappedName = topoToDataMapping[lowerTopoName];
    if (dataMap.has(mappedName)) {
      return dataMap.get(mappedName);
    }
  }
  
  return null;
};

/**
 * Transforme un array de pays du backend vers le format TopoJSON
 */
export const transformCountriesData = (backendData) => {
  return backendData.map(item => ({
    ...item,
    country: normalizeCountryNameFromBackend(item.country)
  }));
};