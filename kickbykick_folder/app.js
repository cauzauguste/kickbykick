(function(){
  // Utilities
  const qs = sel => document.querySelector(sel);
  const qsa = sel => document.querySelectorAll(sel);
  const formatPrice = n => `$${n.toFixed(2)}`;
  const getQueryParam = name => new URL(window.location.href).searchParams.get(name);
  const getUser = () => {try{return JSON.parse(localStorage.getItem('kbk_user'))}catch(e){return null}};
  const setUser = u => localStorage.setItem('kbk_user', JSON.stringify(u));
  
  const VOTE_KEY = 'kbk_votes_v1';
  const getVotes = () => JSON.parse(localStorage.getItem(VOTE_KEY) || '{}');
  const saveVotes = v => localStorage.setItem(VOTE_KEY, JSON.stringify(v));
  const findProduct = id => window.PRODUCTS.find(p => p.id === Number(id));
  function formatVoteScore(score) {
    if(score >= 0) {
      return `+${score}`;
    }
    return score;
  }

  function renderListing(){
    const container = qs('#product-list');
    if(!container) return;
    container.innerHTML = window.PRODUCTS.map(p => `
      <div class="card">
        <img src="${p.image}" alt="${p.name}">
        <h3>${p.name}</h3>
        <div class="meta">
          <span class="badge">${p.brand}</span>
          <span class="small-muted">${formatPrice(p.currentPrice)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px">
          <span class="badge">${formatVoteScore(p.voteScore)}</span>
          <a href="sneaker-detail.html?id=${p.id}" class="btn">View</a>
        </div>
      </div>
    `).join('');
  }

  function formatCountdown(ms){
    const days = Math.floor(ms / 86400000);
    const hrs = Math.floor((ms % 86400000) / 3600000);
    const mins = Math.floor((ms % 3600000) / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    return `${days}d ${hrs}h ${mins}m ${secs}s`;
  }

  function startCountdown(endTime, el){
    const end = new Date(endTime).getTime();
    const tick = () => {
      const diff = end - Date.now();
      if(diff <= 0) {
        el.textContent = 'Ended';
      } else {
        el.textContent = formatCountdown(diff);
      }
      if(diff <= 0) clearInterval(timer);
    };
    tick();
    const timer = setInterval(tick, 1000);
  }

  function requireAuth(){
    if(!getUser()){
      window.location.href = `login.html?returnUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`;
      return false;
    }
    return true;
  }

  function handleVote(productId, direction){
    if(!requireAuth()) return;
    const votes = getVotes();
    const p = findProduct(productId);
    const voteEl = qs('#vote-score');
    
    if(votes[productId] === direction){
      let action = 'upvoted';
      if(direction !== 1) {
        action = 'downvoted';
      }
      alert(`You already ${action}`);
      return;
    }
    if(votes[productId] === -direction){
      if(direction === 1) {
        p.downvotes--;
      } else {
        p.upvotes--;
      }
      p.voteScore += direction;
    }
    if(direction === 1) {
      p.upvotes++;
    } else {
      p.downvotes++;
    }
    p.voteScore += direction;
    votes[productId] = direction;
    saveVotes(votes);
    voteEl.textContent = formatVoteScore(p.voteScore);
  }

  function renderDetail(){
    const id = getQueryParam('id');
    const p = findProduct(id);
    if(!p) return;
    
    const cont = qs('#product-detail');
    if(!cont) return;

    let auctionHTML = '';
    if(p.auctionEndTime) {
      auctionHTML = `<p>Auction ends: <span id="auction-countdown" class="countdown"></span></p>`;
    }
    
    let bidButtonHTML = '';
    if(p.type !== 'buy-now') {
      bidButtonHTML = '<button id="place-bid" class="btn" style="background:#222">Place Bid</button>';
    }
    
    let commentsHTML = '<p class="small-muted">No comments yet.</p>';
    if(p.comments.length) {
      commentsHTML = p.comments.map(c => `<div class="card"><strong>${c.user}</strong><p>${c.text}</p></div>`).join('');
    }
    
    cont.innerHTML = `
      <div class="gallery"><img src="${p.image}" alt="${p.name}" style="width:100%;border-radius:6px"></div>
      <div class="info">
        <h2>${p.name}</h2>
        <p class="small-muted">${p.brand} • ${p.colorway}</p>
        <p>${p.description}</p>
        <p><strong>Condition:</strong> ${p.condition}</p>
        <p><strong>Price:</strong> ${formatPrice(p.currentPrice)}</p>
        ${auctionHTML}
        <div class="vote">
          <button id="upvote" class="btn">Upvote</button>
          <button id="downvote" class="btn" style="background:#ddd;color:#111">Downvote</button>
          <span style="margin-left:8px" id="vote-score">${formatVoteScore(p.voteScore)}</span>
        </div>
        <div style="margin-top:12px">
          <label for="size">Size</label>
          <select id="size">${p.sizes.map(s => `<option>${s}</option>`).join('')}</select>
        </div>
        <div style="margin-top:12px;display:flex;gap:8px">
          <button id="buy-now" class="btn">Buy Now</button>
          ${bidButtonHTML}
        </div>
        <div style="margin-top:18px">
          <h3>Comments</h3>
          <div id="comments">${commentsHTML}</div>
        </div>
      </div>
    `;

    if(p.auctionEndTime) startCountdown(p.auctionEndTime, qs('#auction-countdown'));
    
    qs('#upvote').addEventListener('click', () => handleVote(p.id, 1));
    qs('#downvote').addEventListener('click', () => handleVote(p.id, -1));
    qs('#buy-now').addEventListener('click', () => { if(requireAuth()) alert('Added to cart (simulated)'); });
    
    const bidBtn = qs('#place-bid');
    if(bidBtn) bidBtn.addEventListener('click', () => {
      if(!requireAuth()) return;
      const bid = prompt('Enter your bid amount (USD)');
      if(bid) alert('Bid submitted (simulated)');
    });
  }

  function handleLoginForm(){
    const form = qs('#login-form');
    if(!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const email = qs('#email').value;
      setUser({name: email.split('@')[0], email});
      let returnUrl = new URL(window.location.href).searchParams.get('returnUrl');
      if(!returnUrl) {
        returnUrl = 'home.html';
      }
      window.location.href = returnUrl;
    });
  }

  function handleRegisterForm(){
    const form = qs('#register-form');
    if(!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const email = qs('#reg-email').value;
      let userName = qs('#reg-first').value;
      if(!userName) {
        userName = email.split('@')[0];
      }
      setUser({name: userName, email});
      window.location.href = 'home.html';
    });
  }

  function renderProfile(){
    const cont = qs('#profile-root');
    if(!cont) return;
    const u = getUser();
    if(!u){
      cont.innerHTML = '<p>Please <a href="login.html">login</a>.</p>';
      return;
    }
    cont.innerHTML = `<h2>${u.name}</h2><p>${u.email}</p><p><a href="#" id="logout">Log out</a></p>`;
    qs('#logout').addEventListener('click', () => {
      localStorage.removeItem('kbk_user');
      window.location.href = 'home.html';
    });
  }

  function renderAdmin(){
    const root = qs('#admin-root');
    if(!root) return;
    root.innerHTML = `
      <table class="table">
        <thead><tr><th>ID</th><th>Name</th><th>Stock</th><th>Vote</th></tr></thead>
        <tbody>${window.PRODUCTS.map(p => `<tr><td>${p.id}</td><td>${p.name}</td><td>${p.sizes.length}</td><td>${p.voteScore}</td></tr>`).join('')}</tbody>
      </table>
    `;
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderListing();
    renderDetail();
    handleLoginForm();
    handleRegisterForm();
    renderProfile();
    renderAdmin();
  });
})();
