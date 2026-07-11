// DOM Elements
const favoritesGrid = document.getElementById('favoritesGrid');
const noFavoritesMessage = document.getElementById('noFavoritesMessage');
const movieModal = new bootstrap.Modal(document.getElementById('movieModal'));
const movieTitleElement = document.getElementById('movieTitle');
const movieDetailsElement = document.getElementById('movieDetails');
const removeButton = document.getElementById('removeButton');

// API Configuration
const API_KEY = 'fa3d3c4c'; // Free OMDb API key
const BASE_URL = 'https://www.omdbapi.com/';

// Current movie being viewed in detail
let currentMovie = null;

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
  // Load favorites
  loadFavorites();
  
  // Setup event listeners
  removeButton.addEventListener('click', removeFromFavorites);
  
  // Listen for localStorage changes (from other tabs)
  window.addEventListener('storage', loadFavorites);
});

// Load favorites from localStorage
function loadFavorites() {
  const favorites = getFavorites();
  
  if (favorites.length === 0) {
    // Show no favorites message
    noFavoritesMessage.classList.remove('d-none');
    favoritesGrid.classList.add('d-none');
  } else {
    // Hide no favorites message
    noFavoritesMessage.classList.add('d-none');
    favoritesGrid.classList.remove('d-none');
    
    // Display favorites
    displayFavorites(favorites);
  }
}

// Display favorite movies
function displayFavorites(movies) {
  // Clear previous results
  favoritesGrid.innerHTML = '';
  
  // Create movie cards
  movies.forEach(movie => {
    const movieCard = createMovieCard(movie);
    favoritesGrid.appendChild(movieCard);
  });
}

// Create a movie card element
function createMovieCard(movie) {
  const col = document.createElement('div');
  col.className = 'col';
  
  const posterUrl = movie.Poster !== 'N/A' 
    ? movie.Poster 
    : 'placeholder.png';
  
  col.innerHTML = `
    <div class="card h-100 movie-card" data-imdb-id="${movie.imdbID}">
      <div class="card-img-container">
        <img src="${posterUrl}" class="card-img-top" alt="${movie.Title} poster">
        <i class="fas fa-heart favorite-icon active" 
           data-imdb-id="${movie.imdbID}" 
           onclick="event.stopPropagation(); removeMovieCard(this)"></i>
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

// Remove movie card when clicking the heart icon
function removeMovieCard(element) {
  const imdbID = element.dataset.imdbId;
  removeFavorite(imdbID);
  
  // Remove card with animation
  const card = element.closest('.col');
  card.style.transition = 'all 0.35s cubic-bezier(0.16, 1, 0.3, 1)';
  card.style.transform = 'scale(0.8) translateY(20px)';
  card.style.opacity = '0';
  
  setTimeout(() => {
    card.remove();
    
    // Check if there are any favorites left
    if (favoritesGrid.children.length === 0) {
      noFavoritesMessage.classList.remove('d-none');
      favoritesGrid.classList.add('d-none');
    }
  }, 350);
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

// Remove from favorites via modal button
function removeFromFavorites() {
  if (!currentMovie) return;
  
  removeFavorite(currentMovie.imdbID);
  
  // Close modal
  movieModal.hide();
  
  // Remove card with animation
  const card = document.querySelector(`.movie-card[data-imdb-id="${currentMovie.imdbID}"]`).closest('.col');
  
  if (card) {
    card.style.transition = 'all 0.3s ease';
    card.style.transform = 'scale(0.8)';
    card.style.opacity = '0';
    
    setTimeout(() => {
      card.remove();
      
      // Check if there are any favorites left
      if (favoritesGrid.children.length === 0) {
        noFavoritesMessage.classList.remove('d-none');
        favoritesGrid.classList.add('d-none');
      }
    }, 300);
  }
}

// Favorites management functions
function getFavorites() {
  const favorites = localStorage.getItem('moviehub_favorites');
  return favorites ? JSON.parse(favorites) : [];
}

function removeFavorite(imdbID) {
  const favorites = getFavorites();
  const updatedFavorites = favorites.filter(movie => movie.imdbID !== imdbID);
  localStorage.setItem('moviehub_favorites', JSON.stringify(updatedFavorites));
  
  // Dispatch storage event for cross-page communication
  window.dispatchEvent(new Event('storage'));
}