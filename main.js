// API Configuration
const API_KEY = 'fa3d3c4c'; // Free OMDb API key
const BASE_URL = 'https://www.omdbapi.com/';

// DOM Elements
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('searchInput');
const searchButton = document.getElementById('searchButton');
const popularSearches = document.getElementById('popularSearches');
const welcomeSection = document.getElementById('welcomeSection');
const loadingSpinner = document.getElementById('loadingSpinner');
const errorMessage = document.getElementById('errorMessage');
const errorText = document.getElementById('errorText');
const retryButton = document.getElementById('retryButton');
const noResultsMessage = document.getElementById('noResultsMessage');
const searchResults = document.getElementById('searchResults');
const searchResultsTitle = document.getElementById('searchResultsTitle');
const moviesGrid = document.getElementById('moviesGrid');
const movieModal = new bootstrap.Modal(document.getElementById('movieModal'));
const movieTitleElement = document.getElementById('movieTitle');
const movieDetailsElement = document.getElementById('movieDetails');
const favoriteButton = document.getElementById('favoriteButton');

// Current movie being viewed in detail
let currentMovie = null;

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
  // Setup event listeners
  searchForm.addEventListener('submit', handleSearch);
  retryButton.addEventListener('click', retrySearch);
  popularSearches.addEventListener('click', handlePopularSearch);
  favoriteButton.addEventListener('click', toggleFavorite);
  
  // Check if URL has search parameter
  const urlParams = new URLSearchParams(window.location.search);
  const searchQuery = urlParams.get('search');
  
  if (searchQuery) {
    searchInput.value = searchQuery;
    searchMovies(searchQuery);
  }
});

// Handle search form submission
function handleSearch(e) {
  e.preventDefault();
  const query = searchInput.value.trim();
  
  if (query) {
    searchMovies(query);
    // Update URL with search query for sharing/bookmarking
    const url = new URL(window.location);
    url.searchParams.set('search', query);
    window.history.pushState({}, '', url);
  }
}

// Handle clicks on popular search buttons
function handlePopularSearch(e) {
  if (e.target.classList.contains('popular-search')) {
    const query = e.target.textContent;
    searchInput.value = query;
    searchMovies(query);
  }
}

// Retry failed search
function retrySearch() {
  const query = searchInput.value.trim();
  if (query) {
    searchMovies(query);
  }
}

// Search movies using OMDb API
async function searchMovies(query) {
  // Show loading spinner
  setVisibility({
    welcome: false,
    loading: true,
    error: false,
    noResults: false,
    results: false
  });
  
  try {
    const response = await fetch(
      `${BASE_URL}?apikey=${API_KEY}&s=${encodeURIComponent(query)}&type=movie`
    );
    
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    
    const data = await response.json();
    
    if (data.Response === 'False') {
      // No results found
      setVisibility({
        welcome: false,
        loading: false,
        error: false,
        noResults: true,
        results: false
      });
      return;
    }
    
    // Display results
    displaySearchResults(data.Search, query);
    
  } catch (error) {
    console.error('Error searching movies:', error);
    errorText.textContent = 'Failed to fetch movies. Please try again.';
    
    setVisibility({
      welcome: false,
      loading: false,
      error: true,
      noResults: false,
      results: false
    });
  }
}

// Display search results
function displaySearchResults(movies, query) {
  // Clear previous results
  moviesGrid.innerHTML = '';
  
  // Update results title
  searchResultsTitle.textContent = `Search Results for "${query}"`;
  
  // Create movie cards
  movies.forEach(movie => {
    const movieCard = createMovieCard(movie);
    moviesGrid.appendChild(movieCard);
  });
  
  // Show results section
  setVisibility({
    welcome: false,
    loading: false,
    error: false,
    noResults: false,
    results: true
  });
}

// Create a movie card element
function createMovieCard(movie) {
  const col = document.createElement('div');
  col.className = 'col';
  
  const posterUrl = movie.Poster !== 'N/A' 
    ? movie.Poster 
    : 'placeholder.png';
  
  const isFav = isFavorite(movie.imdbID);
  
  col.innerHTML = `
    <div class="card h-100 movie-card" data-imdb-id="${movie.imdbID}">
      <div class="card-img-container">
        <img src="${posterUrl}" class="card-img-top" alt="${movie.Title} poster">
        <i class="fas fa-heart favorite-icon ${isFav ? 'active' : ''}" 
           data-imdb-id="${movie.imdbID}"
           onclick="event.stopPropagation(); toggleCardFavorite(this, ${JSON.stringify(movie).replace(/"/g, '&quot;')})"></i>
      </div>
      <div class="card-body">
        <h5 class="card-title text-truncate" title="${movie.Title}">${movie.Title}</h5>
        <p class="card-text mb-4">${movie.Year}</p>
        <button class="btn btn-primary">
          <i class="fas fa-info-circle me-2"></i>
          View Details
        </button>
      </div>
    </div>
  `;
  
  // Add click event to open modal
  col.querySelector('.movie-card').addEventListener('click', () => {
    getMovieDetails(movie.imdbID);
  });
  
  return col;
}

// Get detailed movie information
async function getMovieDetails(imdbID) {
  try {
    const response = await fetch(`${BASE_URL}?apikey=${API_KEY}&i=${imdbID}&plot=full`);
    
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    
    const movie = await response.json();
    
    if (movie.Response === 'False') {
      throw new Error(movie.Error || 'Movie details not found');
    }
    
    // Set current movie
    currentMovie = movie;
    
    // Display movie details in modal
    displayMovieDetails(movie);
    
    // Show modal
    movieModal.show();
    
  } catch (error) {
    console.error('Error fetching movie details:', error);
    alert('Failed to load movie details. Please try again.');
  }
}

// Display movie details in modal
function displayMovieDetails(movie) {
  // Set modal title
  movieTitleElement.textContent = movie.Title;
  
  // Check if movie is in favorites
  const isFav = isFavorite(movie.imdbID);
  updateFavoriteButton(isFav);
  
  // Format movie ratings
  const imdbRating = movie.imdbRating !== 'N/A' ? movie.imdbRating : '?';
  const imdbVotes = movie.imdbVotes !== 'N/A' ? movie.imdbVotes : '0';
  
  // Format genres as badges
  const genres = movie.Genre && movie.Genre !== 'N/A'
    ? movie.Genre.split(', ').map(genre => `<span class="genre-badge">${genre}</span>`).join('')
    : '';
  
  // Poster URL
  const posterUrl = movie.Poster !== 'N/A' 
    ? movie.Poster 
    : 'placeholder.png';
  
  // Set modal content
  movieDetailsElement.innerHTML = `
    <div class="row g-4">
      <div class="col-md-4 text-center text-md-start">
        <img src="${posterUrl}" alt="${movie.Title} poster" class="movie-poster img-fluid shadow">
        <div class="mt-4" style="font-family: var(--font-utility);">
          <div class="movie-meta-item">
            <i class="fas fa-star" style="color: var(--marquee-gold);"></i>
            <span>
              <strong style="color: var(--text-primary); font-size: 1.15rem;">${imdbRating}</strong><span style="color: var(--text-secondary);"> / 10</span>
              <span class="d-block" style="font-size: 0.8rem; color: var(--text-muted);">${imdbVotes} votes</span>
            </span>
          </div>
          <div class="movie-meta-item">
            <i class="fas fa-calendar-alt"></i>
            <span><strong style="font-size: 0.8rem; color: var(--text-muted); display:block; font-weight:normal; text-transform: uppercase;">Released</strong> ${movie.Released !== 'N/A' ? movie.Released : 'Unknown'}</span>
          </div>
          <div class="movie-meta-item">
            <i class="fas fa-clock"></i>
            <span><strong style="font-size: 0.8rem; color: var(--text-muted); display:block; font-weight:normal; text-transform: uppercase;">Runtime</strong> ${movie.Runtime !== 'N/A' ? movie.Runtime : 'Unknown'}</span>
          </div>
          <div class="movie-meta-item">
            <i class="fas fa-certificate"></i>
            <span><strong style="font-size: 0.8rem; color: var(--text-muted); display:block; font-weight:normal; text-transform: uppercase;">Rated</strong> ${movie.Rated !== 'N/A' ? movie.Rated : 'Not Rated'}</span>
          </div>
        </div>
      </div>
      <div class="col-md-8">
        <p class="movie-plot lead">${movie.Plot !== 'N/A' ? movie.Plot : 'No plot available.'}</p>
        
        <div class="mb-4">
          <div class="d-flex flex-wrap">
            ${genres || '<span class="text-muted">No genres listed</span>'}
          </div>
        </div>
        
        <hr style="border-top: 1px solid rgba(255,255,255,0.08); margin: 1.5rem 0;">
        
        <div class="row row-cols-1 row-cols-sm-2 g-3">
          <div class="col">
            <div class="detail-block">
              <strong>Director</strong>
              <span>${movie.Director !== 'N/A' ? movie.Director : 'Unknown'}</span>
            </div>
          </div>
          <div class="col">
            <div class="detail-block">
              <strong>Writer</strong>
              <span>${movie.Writer !== 'N/A' ? movie.Writer : 'Unknown'}</span>
            </div>
          </div>
          <div class="col-12">
            <div class="detail-block">
              <strong>Actors</strong>
              <span>${movie.Actors !== 'N/A' ? movie.Actors : 'Unknown'}</span>
            </div>
          </div>
        </div>
        
        ${movie.Awards !== 'N/A' ? `
          <div class="awards-section">
            <div class="d-flex align-items-center">
              <i class="fas fa-award fa-lg me-3" style="color: var(--marquee-gold);"></i>
              <div>
                <strong style="color: var(--marquee-gold); font-family: var(--font-display); font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.5px; display: block; margin-bottom: 0.2rem;">Awards & Accolades</strong>
                <span style="color: var(--text-primary); font-size: 0.95rem;">${movie.Awards}</span>
              </div>
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

// Toggle favorite status on movie card
function toggleCardFavorite(element, movie) {
  const imdbID = element.dataset.imdbId;
  const isFav = element.classList.contains('active');
  
  if (isFav) {
    removeFavorite(imdbID);
    element.classList.remove('active');
  } else {
    addFavorite(movie);
    element.classList.add('active');
  }
}

// Toggle favorite status in modal
function toggleFavorite() {
  if (!currentMovie) return;
  
  const imdbID = currentMovie.imdbID;
  const isFav = isFavorite(imdbID);
  
  if (isFav) {
    removeFavorite(imdbID);
  } else {
    // Save only relevant data for favorites
    const movieSummary = {
      imdbID: currentMovie.imdbID,
      Title: currentMovie.Title,
      Year: currentMovie.Year,
      Poster: currentMovie.Poster,
      Type: currentMovie.Type
    };
    
    addFavorite(movieSummary);
  }
  
  // Update UI
  updateFavoriteButton(!isFav);
  
  // Update card if visible
  const cardIcon = document.querySelector(`.favorite-icon[data-imdb-id="${imdbID}"]`);
  if (cardIcon) {
    cardIcon.classList.toggle('active');
  }
}

// Update favorite button in modal
function updateFavoriteButton(isFavorite) {
  favoriteButton.textContent = isFavorite ? 'Remove from Favorites' : 'Add to Favorites';
  favoriteButton.className = isFavorite ? 'btn btn-danger' : 'btn btn-outline-danger';
}

// Favorites management functions
function getFavorites() {
  const favorites = localStorage.getItem('moviehub_favorites');
  return favorites ? JSON.parse(favorites) : [];
}

function addFavorite(movie) {
  const favorites = getFavorites();
  
  // Check if movie already exists in favorites
  if (!favorites.some(fav => fav.imdbID === movie.imdbID)) {
    const updatedFavorites = [...favorites, movie];
    localStorage.setItem('moviehub_favorites', JSON.stringify(updatedFavorites));
    
    // Dispatch storage event for cross-page communication
    window.dispatchEvent(new Event('storage'));
  }
}

function removeFavorite(imdbID) {
  const favorites = getFavorites();
  const updatedFavorites = favorites.filter(movie => movie.imdbID !== imdbID);
  localStorage.setItem('moviehub_favorites', JSON.stringify(updatedFavorites));
  
  // Dispatch storage event for cross-page communication
  window.dispatchEvent(new Event('storage'));
}

function isFavorite(imdbID) {
  const favorites = getFavorites();
  return favorites.some(movie => movie.imdbID === imdbID);
}

// Utility function to control visibility of UI sections
function setVisibility({ welcome, loading, error, noResults, results }) {
  welcomeSection.classList.toggle('d-none', !welcome);
  loadingSpinner.classList.toggle('d-none', !loading);
  errorMessage.classList.toggle('d-none', !error);
  noResultsMessage.classList.toggle('d-none', !noResults);
  searchResults.classList.toggle('d-none', !results);
}