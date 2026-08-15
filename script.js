// script.js (updated) - generates SVG placeholders on-the-fly when item image is missing
const cart = [];
const cartItemsEl = document.getElementById('cart-items');
const cartTotalEl = document.getElementById('cart-total');
const placeOrderBtn = document.getElementById('place-order');
const clearCartBtn = document.getElementById('clear-cart');
const FREE_GARLIC_THRESHOLD = 300; // change threshold here
const FREE_GARLIC_NAME = "Free Garlic Bread (Offer)";

document.querySelectorAll('.add-btn').forEach(btn=>{
  btn.addEventListener('click', (e)=>{
    const card = btn.closest('.card, .pizza-card');
    let name = card.dataset.name || card.getAttribute('data-name');
    // pizza special handling
    let price = Number(card.dataset.price || 0);
    if(card.classList.contains('pizza-card') && btn.classList.contains('pizza-add')){
      const select = card.querySelector('.size-select');
      const size = select ? select.value : 'med';
      price = Number(card.getAttribute('data-pr-' + size) || price || 0);
      name = name + ' (' + size.toUpperCase() + ')';
    } else {
      price = Number(card.dataset.price || card.getAttribute('data-price') || 0);
    }
    addToCart({name, price, qty:1});
  })
});

function addToCart(item){
  const existing = cart.find(i => i.name === item.name);
  if(existing){
    existing.qty += item.qty;
  } else {
    cart.push(item);
  }
  applyFreeGarlicOffer();
  renderCart();
}

function applyFreeGarlicOffer(){
  const idx = cart.findIndex(i => i.name === FREE_GARLIC_NAME);
  if(idx !== -1) cart.splice(idx,1);
  const total = calcTotal(false);
  if(total >= FREE_GARLIC_THRESHOLD){
    cart.push({name:FREE_GARLIC_NAME, price:0, qty:1});
  }
}

function renderCart(){
  cartItemsEl.innerHTML = '';
  cart.forEach((item, index)=>{
    const div = document.createElement('div');
    div.className = 'cart-item';

    const img = document.createElement('img');
    // try to find matching image file by slug
    const slug = item.name.toLowerCase().replace(/[^a-z0-9]+/g,'_');
    img.src = `images/${slug}.jpg`;

    // onerror: replace with generated SVG data URL (only once)
    img.addEventListener('error', function handler(){
      img.removeEventListener('error', handler);
      img.src = generatePlaceholderDataUrl(item.name, 400, 300);
    });

    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.innerHTML = `<strong>${item.name}</strong><small>₹${item.price} x ${item.qty} = ₹${item.price*item.qty}</small>`;

    const qty = document.createElement('div');
    qty.className = 'qty';
    qty.innerHTML = `<button data-i="${index}" class="dec">-</button><span>${item.qty}</span><button data-i="${index}" class="inc">+</button>`;

    const remove = document.createElement('button');
    remove.textContent = '✕';
    remove.style.background='transparent';
    remove.style.border='none';
    remove.style.color='#999';
    remove.style.cursor='pointer';
    remove.addEventListener('click', ()=>{ cart.splice(index,1); applyFreeGarlicOffer(); renderCart(); });

    div.appendChild(img);
    div.appendChild(meta);
    div.appendChild(qty);
    div.appendChild(remove);
    cartItemsEl.appendChild(div);
  });

  // attach inc/dec
  document.querySelectorAll('.inc').forEach(b=>b.addEventListener('click', (e)=>{
    const i=Number(e.target.dataset.i);
    cart[i].qty++;
    applyFreeGarlicOffer();
    renderCart();
  }));
  document.querySelectorAll('.dec').forEach(b=>b.addEventListener('click', (e)=>{
    const i=Number(e.target.dataset.i);
    cart[i].qty--;
    if(cart[i].qty<=0) cart.splice(i,1);
    applyFreeGarlicOffer();
    renderCart();
  }));

  cartTotalEl.textContent = `Total: ₹${calcTotal(true)}`;
}

function calcTotal(includeFree=true){
  return cart.reduce((s,i)=> s + (Number(i.price || 0) * i.qty), 0);
}

placeOrderBtn.addEventListener('click', ()=>{
  if(cart.length===0){ alert('Your cart is empty.'); return; }
  const payment = document.querySelector('input[name="payment"]:checked').value;
  const notes = document.getElementById('notes').value;
  const summary = cart.map(i=> `${i.name} x${i.qty} = ₹${i.price*i.qty}`).join('\n');
  const total = calcTotal(true);
  alert(`Order Summary:\n\n${summary}\n\nTotal: ₹${total}\nPayment method: ${payment}\n\nNotes: ${notes}\n\nThank you! Please call/WhatsApp 97298-16607 to confirm your COD order or wait for our confirmation message.`);
  cart.length=0;
  renderCart();
});

clearCartBtn.addEventListener('click', ()=>{
  if(confirm('Clear cart?')){ cart.length=0; renderCart(); }
});

renderCart();

/* ---------- helper: SVG placeholder generator (returns data:image/svg+xml;base64,...) ---------- */
function generatePlaceholderDataUrl(text, width=400, height=300){
  const label = (text || 'Item').toString().trim().slice(0,30);
  const bg = '#1a1a1a';
  const accent = '#d4af37';
  const muted = '#bdbdbd';
  const font = 'Montserrat, Arial, sans-serif';

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs>
      <linearGradient id="g" x1="0" x2="1">
        <stop offset="0" stop-color="#0b0b0b"/>
        <stop offset="1" stop-color="#161616"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <g>
      <rect x="12" y="12" rx="8" ry="8" width="${width-24}" height="${height-24}" fill="${bg}" opacity="0.6"/>
    </g>
    <text x="50%" y="48%" font-family="${font}" font-size="20" fill="${accent}" text-anchor="middle" dominant-baseline="central" style="font-weight:700">${escapeXml(label)}</text>
    <text x="50%" y="${height - 28}" font-family="${font}" font-size="12" fill="${muted}" text-anchor="middle" dominant-baseline="central">${escapeXml('Metro Burger Point')}</text>
  </svg>`.trim();

  const base64 = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
  return base64;
}

function escapeXml(unsafe){
  return unsafe.replace(/[&<>'"]/g, function (c) {
    switch (c) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case "'": return '&apos;';
      case '"': return '&quot;';
    }
  });
}
