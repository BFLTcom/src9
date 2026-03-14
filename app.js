/**
 * L910 Framework - Cinema Posters Application
 * Афиша кинотеатра (Cinema Posters)
 */

const { L910Framework, bodyParser } = require('./framework/index');
const fs = require('fs');
const path = require('path');

// Initialize the framework
const app = new L910Framework();

// Data files paths
const MOVIES_FILE = path.join(__dirname, 'data', 'movies.json');
const CINEMAS_FILE = path.join(__dirname, 'data', 'cinemas.json');

// Helper function to read JSON file
function readJsonFile(filePath) {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`Error reading ${filePath}:`, error);
    return [];
  }
}

// Helper function to write JSON file
function writeJsonFile(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error(`Error writing ${filePath}:`, error);
    return false;
  }
}

// Helper to generate random ID
function generateId(arr) {
  return arr.length > 0 ? Math.max(...arr.map(item => item.id)) + 1 : 1;
}

// Helper to generate random data for POST
function generateRandomMovie() {
  const titles = ['Дюна', 'Дэдпул', 'Барби', 'Оппенгеймер', 'Аватар', 'Мстители'];
  const directors = ['Кристофер Нолан', 'Джеймс Кэмерон', 'Квентин Тарантино', 'Ридли Скотт'];
  const genres = ['Фантастика', 'Боевик', 'Комедия', 'Драма', 'Ужасы'];
  
  return {
    title: titles[Math.floor(Math.random() * titles.length)],
    director: directors[Math.floor(Math.random() * directors.length)],
    genre: genres[Math.floor(Math.random() * genres.length)],
    duration: Math.floor(Math.random() * 90) + 90,
    isPremiere: Math.random() > 0.5,
    releaseDate: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    actors: ['Актер 1', 'Актер 2'],
    cinemaId: Math.floor(Math.random() * 4) + 1,
    price: Math.floor(Math.random() * 300) + 200,
    available: Math.random() > 0.3,
    rating: Math.round((Math.random() * 2 + 7) * 10) / 10
  };
}

function generateRandomCinema() {
  const names = ['Премьер', 'Старлайт', 'Вип Кино', 'КиноЛэнд'];
  const cities = ['Москва', 'Санкт-Петербург', 'Казань', 'Екатеринбург'];
  const streets = ['ул. Мира', 'пр. Ленина', 'наб. реки', 'центральная'];
  const genres = ['Боевик', 'Комедия', 'Драма', 'Мелодрама', 'Ужасы'];
  
  return {
    name: names[Math.floor(Math.random() * names.length)],
    city: cities[Math.floor(Math.random() * cities.length)],
    address: `${streets[Math.floor(Math.random() * streets.length)]}, ${Math.floor(Math.random() * 50) + 1}`,
    halls: Math.floor(Math.random() * 8) + 2,
    isOpen: Math.random() > 0.2,
    openingDate: new Date(2000 + Math.floor(Math.random() * 20), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1).toISOString().split('T')[0],
    genres: [genres[Math.floor(Math.random() * genres.length)]],
    rating: Math.round((Math.random() * 1.5 + 3.5) * 10) / 10,
    phone: `+7 (${Math.floor(Math.random() * 900) + 100}) ${Math.floor(Math.random() * 900) + 100}-${Math.floor(Math.random() * 90) + 10}-${Math.floor(Math.random() * 90) + 10}`
  };
}

// Apply body parser middleware
app.use(bodyParser);

// ==================== CINEMAS ROUTES ====================

// GET /cinemas - Get all cinemas
app.get('/cinemas', (req, res) => {
  const cinemas = readJsonFile(CINEMAS_FILE);
  res.json(cinemas);
});

// GET /cinemas/:id - Get cinema by ID
app.get('/cinemas/:id', (req, res) => {
  const cinemas = readJsonFile(CINEMAS_FILE);
  const id = parseInt(req.params.id);
  const cinema = cinemas.find(c => c.id === id);
  
  if (!cinema) {
    return res.status(404).json({ error: 'Cinema not found' });
  }
  
  res.json(cinema);
});

// POST /cinemas - Create new cinema
app.post('/cinemas', (req, res) => {
  const cinemas = readJsonFile(CINEMAS_FILE);
  
  // Use provided data or generate random
  const newCinema = req.body && Object.keys(req.body).length > 0 
    ? { ...req.body, id: generateId(cinemas) }
    : { ...generateRandomCinema(), id: generateId(cinemas) };
  
  cinemas.push(newCinema);
  
  if (writeJsonFile(CINEMAS_FILE, cinemas)) {
    res.status(201).json(newCinema);
  } else {
    res.status(500).json({ error: 'Failed to save cinema' });
  }
});

// PUT /cinemas/:id - Update cinema completely
app.put('/cinemas/:id', (req, res) => {
  const cinemas = readJsonFile(CINEMAS_FILE);
  const id = parseInt(req.params.id);
  const index = cinemas.findIndex(c => c.id === id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Cinema not found' });
  }
  
  // Use provided data or generate random
  const updatedCinema = req.body && Object.keys(req.body).length > 0
    ? { ...req.body, id }
    : { ...generateRandomCinema(), id };
  
  cinemas[index] = updatedCinema;
  
  if (writeJsonFile(CINEMAS_FILE, cinemas)) {
    res.json(updatedCinema);
  } else {
    res.status(500).json({ error: 'Failed to update cinema' });
  }
});

// PATCH /cinemas/:id - Partially update cinema
app.patch('/cinemas/:id', (req, res) => {
  const cinemas = readJsonFile(CINEMAS_FILE);
  const id = parseInt(req.params.id);
  const index = cinemas.findIndex(c => c.id === id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Cinema not found' });
  }
  
  // Merge existing with new data (not idempotent as required)
  const patchedCinema = {
    ...cinemas[index],
    ...req.body,
    // Add random modification to ensure non-idempotent behavior
    lastModified: new Date().toISOString()
  };
  
  cinemas[index] = patchedCinema;
  
  if (writeJsonFile(CINEMAS_FILE, cinemas)) {
    res.json(patchedCinema);
  } else {
    res.status(500).json({ error: 'Failed to patch cinema' });
  }
});

// DELETE /cinemas/:id - Delete cinema
app.delete('/cinemas/:id', (req, res) => {
  const cinemas = readJsonFile(CINEMAS_FILE);
  const id = parseInt(req.params.id);
  const index = cinemas.findIndex(c => c.id === id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Cinema not found' });
  }
  
  const deleted = cinemas.splice(index, 1)[0];
  
  if (writeJsonFile(CINEMAS_FILE, cinemas)) {
    res.json({ message: 'Cinema deleted successfully', deleted });
  } else {
    res.status(500).json({ error: 'Failed to delete cinema' });
  }
});

// ==================== MOVIES ROUTES ====================

// GET /movies - Get all movies
app.get('/movies', (req, res) => {
  const movies = readJsonFile(MOVIES_FILE);
  res.json(movies);
});

// GET /movies/:id - Get movie by ID
app.get('/movies/:id', (req, res) => {
  const movies = readJsonFile(MOVIES_FILE);
  const id = parseInt(req.params.id);
  const movie = movies.find(m => m.id === id);
  
  if (!movie) {
    return res.status(404).json({ error: 'Movie not found' });
  }
  
  res.json(movie);
});

// POST /movies - Create new movie
app.post('/movies', (req, res) => {
  const movies = readJsonFile(MOVIES_FILE);
  
  // Use provided data or generate random
  const newMovie = req.body && Object.keys(req.body).length > 0
    ? { ...req.body, id: generateId(movies) }
    : { ...generateRandomMovie(), id: generateId(movies) };
  
  movies.push(newMovie);
  
  if (writeJsonFile(MOVIES_FILE, movies)) {
    res.status(201).json(newMovie);
  } else {
    res.status(500).json({ error: 'Failed to save movie' });
  }
});

// PUT /movies/:id - Update movie completely
app.put('/movies/:id', (req, res) => {
  const movies = readJsonFile(MOVIES_FILE);
  const id = parseInt(req.params.id);
  const index = movies.findIndex(m => m.id === id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Movie not found' });
  }
  
  // Use provided data or generate random
  const updatedMovie = req.body && Object.keys(req.body).length > 0
    ? { ...req.body, id }
    : { ...generateRandomMovie(), id };
  
  movies[index] = updatedMovie;
  
  if (writeJsonFile(MOVIES_FILE, movies)) {
    res.json(updatedMovie);
  } else {
    res.status(500).json({ error: 'Failed to update movie' });
  }
});

// PATCH /movies/:id - Partially update movie
app.patch('/movies/:id', (req, res) => {
  const movies = readJsonFile(MOVIES_FILE);
  const id = parseInt(req.params.id);
  const index = movies.findIndex(m => m.id === id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Movie not found' });
  }
  
  // Merge existing with new data (not idempotent as required)
  const patchedMovie = {
    ...movies[index],
    ...req.body,
    // Add random modification to ensure non-idempotent behavior
    lastModified: new Date().toISOString(),
    views: (movies[index].views || 0) + 1
  };
  
  movies[index] = patchedMovie;
  
  if (writeJsonFile(MOVIES_FILE, movies)) {
    res.json(patchedMovie);
  } else {
    res.status(500).json({ error: 'Failed to patch movie' });
  }
});

// DELETE /movies/:id - Delete movie
app.delete('/movies/:id', (req, res) => {
  const movies = readJsonFile(MOVIES_FILE);
  const id = parseInt(req.params.id);
  const index = movies.findIndex(m => m.id === id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Movie not found' });
  }
  
  const deleted = movies.splice(index, 1)[0];
  
  if (writeJsonFile(MOVIES_FILE, movies)) {
    res.json({ message: 'Movie deleted successfully', deleted });
  } else {
    res.status(500).json({ error: 'Failed to delete movie' });
  }
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Cinema Posters API running on http://localhost:${PORT}`);
});
