/* MediMate website — Railway-backed doctor directory, chat, and appointments */
const $ = (s, c=document) => c.querySelector(s);
const $$ = (s, c=document) => [...c.querySelectorAll(s)];
const API_BASE_URL = 'https://medimate-backend-production-c70f6986.up.railway.app';
const AUTH_TOKEN_KEY = 'medimate_auth_token';
const AUTH_SESSION_KEY = 'medimate_authenticated_tab';

const DOCTORS = Object.create(null);
const DOCTOR_IMAGES = {
  'Dr. Weber Micheal': 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=600&q=80&auto=format&fit=crop',
  'Dr. Elizabeth Blackwell': 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=600&q=80&auto=format&fit=crop',
  'Dr. Luca Thompson': 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=600&q=80&auto=format&fit=crop',
  'Dr. Sofia Martinez': 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=600&q=80&auto=format&fit=crop',
  'Dr. Michael Chen': 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=600&q=80&auto=format&fit=crop',
  'Dr. Amara Osei': 'https://images.unsplash.com/photo-1651008376811-b90baee60c1f?w=600&q=80&auto=format&fit=crop',
  'Dr. James Park': 'https://randomuser.me/api/portraits/men/52.jpg',
  'Dr. Sarah Johnson': 'https://randomuser.me/api/portraits/women/65.jpg',
};

function escapeHtml(value){
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
  })[char]);
}

/* ---------- toast ---------- */
function toast(msg){
  const w = $('#toastWrap');
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  w.appendChild(t);
  setTimeout(()=>{ t.style.opacity='0'; t.style.translate='0 10px'; setTimeout(()=>t.remove(),300); }, 2400);
  if(navigator.vibrate) try{navigator.vibrate(12)}catch(e){}
}

/* ---------- ripple + tap sound feel ---------- */
document.addEventListener('pointerdown', e=>{
  const el = e.target.closest('.tap');
  if(!el) return;
  if(navigator.vibrate) try{navigator.vibrate(8)}catch(err){}
  const r = el.getBoundingClientRect();
  const d = Math.max(r.width, r.height);
  const s = document.createElement('span');
  s.className='ripple';
  s.style.width = s.style.height = d+'px';
  s.style.left = (e.clientX - r.left - d/2)+'px';
  s.style.top = (e.clientY - r.top - d/2)+'px';
  el.appendChild(s);
  setTimeout(()=>s.remove(), 650);
}, {passive:true});

/* ---------- cursor glow + magnetic ---------- */
const glow = $('#cursorGlow');
window.addEventListener('pointermove', e=>{
  if(glow){ glow.style.left=e.clientX+'px'; glow.style.top=e.clientY+'px'; }
  // hero parallax
  const hp = $('#heroPhones');
  if(hp && window.innerWidth>900){
    const cx = (e.clientX/window.innerWidth - .5), cy=(e.clientY/window.innerHeight - .5);
    hp.style.transform = `translate(${cx*14}px, ${cy*10}px)`;
  }
}, {passive:true});

$$('.magnetic').forEach(btn=>{
  btn.addEventListener('pointermove', e=>{
    const r = btn.getBoundingClientRect();
    const x = e.clientX - r.left - r.width/2, y = e.clientY - r.top - r.height/2;
    btn.style.transform = `translate(${x*.12}px, ${y*.15}px) scale(1.03)`;
  });
  btn.addEventListener('pointerleave', ()=> btn.style.transform='');
});

/* ---------- tilt ---------- */
function bindTilt(){
  if(matchMedia('(pointer:coarse)').matches) return;
  $$('[data-tilt]').forEach(card=>{
    if(card.dataset.tiltBound) return; card.dataset.tiltBound='1';
    card.addEventListener('pointermove', e=>{
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left)/r.width - .5;
      const py = (e.clientY - r.top)/r.height - .5;
      card.style.transform = `perspective(900px) rotateY(${px*12}deg) rotateX(${-py*10}deg) translateZ(6px)`;
    });
    card.addEventListener('pointerleave', ()=> card.style.transform='');
  });
  $$('[data-tilt-sm]').forEach(card=>{
    if(card.dataset.tiltBound) return; card.dataset.tiltBound='1';
    card.addEventListener('pointermove', e=>{
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left)/r.width - .5;
      const py = (e.clientY - r.top)/r.height - .5;
      card.style.transform = `perspective(700px) rotateY(${px*7}deg) rotateX(${-py*6}deg) translateY(-2px)`;
    });
    card.addEventListener('pointerleave', ()=> card.style.transform='');
  });
}
bindTilt();

/* ---------- reveal on scroll ---------- */
const io = new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('visible'); io.unobserve(e.target);} }), {threshold:.12});
$$('.reveal').forEach(el=>io.observe(el));

/* ---------- nav ---------- */
const navLinks = $('#navLinks'), hamburger = $('#hamburger');
hamburger?.addEventListener('click', ()=> navLinks.classList.toggle('open'));
$$('#navLinks a, [data-goto]').forEach(a=>a.addEventListener('click', e=>{
  const id = a.dataset.goto || a.getAttribute('href')?.slice(1);
  if(!id) return;
  e.preventDefault();
  navLinks.classList.remove('open');
  document.getElementById(id)?.scrollIntoView({behavior:'smooth', block:'start'});
  $$('#navLinks a').forEach(x=>x.classList.toggle('active', x.dataset.nav===id));
  $$('.mobile-bar button').forEach(x=>x.classList.toggle('active', x.dataset.goto===id));
  toast('→ '+id.replace('-',' '));
}));
$('#searchToggleBtn')?.addEventListener('click', ()=>{ $('#navSearch').classList.toggle('open'); $('#globalSearch')?.focus(); });
$('#clearSearch')?.addEventListener('click', ()=>{ $('#globalSearch').value=''; applyFilters(); });
$('#notifBtn')?.addEventListener('click', ()=> toast('Notifications are not connected yet'));
$('#demoCallBtn')?.addEventListener('click', ()=> openVideo('Dr. Elizabeth Blackwell'));
$('#promoVideoBtn')?.addEventListener('click', ()=> openVideo('Dr. Elizabeth Blackwell'));

/* ---------- promo carousel ---------- */
(() => {
  const track = $('.promo-track'); if(!track) return;
  const dots = $$('.promo-carousel .dots span');
  let i = 0;
  setInterval(()=>{
    i = (i+1)%3;
    track.style.transform = `translateX(-${i*100}%)`;
    dots.forEach((d,k)=>d.classList.toggle('on', k===i));
  }, 3800);
})();

/* ---------- filtering (specialty + search) ---------- */
let activeSpec = 'all';
$$('#specialtyPills .pill').forEach(p=>p.addEventListener('click', ()=>{
  $$('#specialtyPills .pill').forEach(x=>x.classList.remove('active'));
  p.classList.add('active'); activeSpec = p.dataset.spec;
  applyFilters();
  toast(activeSpec==='all' ? 'Showing all doctors' : 'Filtered: '+activeSpec);
}));
$$('.spec-row .spec').forEach(s=>s.addEventListener('click', ()=>{
  $$('.spec-row .spec').forEach(x=>x.classList.remove('active')); s.classList.add('active');
  toast('Specialty: '+s.textContent.trim());
}));
['globalSearch','doctorSearch'].forEach(id=>{
  document.getElementById(id)?.addEventListener('input', applyFilters);
});
$('#findBtn')?.addEventListener('click', ()=>{ applyFilters(); document.getElementById('doctors')?.scrollIntoView({behavior:'smooth'}); });
$('#resetDocs')?.addEventListener('click', ()=>{ activeSpec='all'; $('#doctorSearch').value=''; $('#globalSearch').value=''; $$('#specialtyPills .pill').forEach((x,k)=>x.classList.toggle('active',k===0)); applyFilters(); });
function applyFilters(){
  const q = (($('#doctorSearch')?.value||'') + ' ' + ($('#globalSearch')?.value||'')).toLowerCase();
  let n = 0;
  $$('#doctorGrid .doc-card').forEach(c=>{
    const name = (c.dataset.name||'').toLowerCase(), spec = (c.dataset.specCard||'').toLowerCase();
    const okQ = !q.trim() || name.includes(q.trim()) || spec.includes(q.trim());
    const okS = activeSpec==='all' || spec===activeSpec.toLowerCase();
    const show = okQ && okS;
    c.style.display = show ? '' : 'none'; if(show) n++;
  });
  $$('#recentVisits .visit-lg').forEach(c=>{
    const spec=(c.dataset.specCard||'').toLowerCase();
    c.style.display = (activeSpec==='all'||spec===activeSpec.toLowerCase()) ? '' : 'none';
  });
  $('#docCount').textContent = n;
  $('#noDocs').classList.toggle('hidden', n!==0);
  $('#noDocsQ').textContent = q.trim();
}

/* ---------- save hearts ---------- */
let storedSavedDoctors = [];
try{
  storedSavedDoctors = JSON.parse(localStorage.getItem('medimate_saved_doctors') || '[]');
  if(!Array.isArray(storedSavedDoctors)) storedSavedDoctors = [];
}catch(error){
  console.error('Could not read saved doctor list:', error);
}
const saved = new Set(storedSavedDoctors.filter(name => typeof name === 'string'));
document.addEventListener('click', e=>{
  const h = e.target.closest('[data-save]');
  if(!h) return;
  const name = h.dataset.save;
  if(saved.has(name)){ saved.delete(name); h.classList.remove('saved'); toast('Removed '+name+' from Saved'); }
  else { saved.add(name); h.classList.add('saved'); toast('♥ Saved '+name); }
  localStorage.setItem('medimate_saved_doctors', JSON.stringify([...saved]));
  syncSaved();
});
function syncSaved(){
  $$('[data-save]').forEach(b=>b.classList.toggle('saved', saved.has(b.dataset.save)));
  $('#savedCount').textContent = saved.size;
  const savedList = $('#savedList');
  savedList.innerHTML = [...saved].map(name=>{
    const doctor = DOCTORS[name];
    if(!doctor) return '';
    return `<article class="saved-card tilt tap reveal" data-name="${escapeHtml(name)}">
      <img src="${DOCTOR_IMAGES[name] || ''}" alt="${escapeHtml(name)}" loading="lazy"/>
      <div><h3>${escapeHtml(name)}</h3><small class="spec-tag">${escapeHtml(doctor.specialty)}</small>
      <p>Sample profile · verify credentials before booking</p><b class="price">$${escapeHtml(doctor.fee)}</b></div>
      <div class="col"><button class="icon-btn tap" data-chat-doctor="${escapeHtml(name)}" aria-label="Ask the AI assistant about ${escapeHtml(name)}">💬</button>
      <button class="heart tap saved" data-save="${escapeHtml(name)}" aria-label="Remove ${escapeHtml(name)} from saved">♥</button></div>
    </article>`;
  }).join('');
  const any = [...saved].length>0;
  $('#noSaved').classList.toggle('hidden', any);
}
syncSaved();

async function loadDoctors(){
  const grid = $('#doctorGrid');
  try{
    const response = await fetch(`${API_BASE_URL}/api/cura/doctors`);
    const result = await response.json();
    if(!response.ok) throw new Error(result.message || 'Could not load doctors');

    grid.innerHTML = '';
    Object.keys(DOCTORS).forEach(name => delete DOCTORS[name]);
    result.data.forEach(doctor=>{
      DOCTORS[doctor.name] = {
        ...doctor,
        spec:doctor.specialty || 'General',
        fee:Number(doctor.consultationFee || 0),
        img:DOCTOR_IMAGES[doctor.name] || '',
      };
    });

    const recentDoctors = $('#recentVisits');
    recentDoctors.innerHTML = result.data.slice(0, 3).map(doctor=>{
      const name = escapeHtml(doctor.name);
      const specialty = escapeHtml(doctor.specialty || 'General');
      const fee = escapeHtml(doctor.consultationFee ?? 'Not listed');
      const image = DOCTOR_IMAGES[doctor.name] || '';
      return `<article class="visit-lg tap" data-tilt-sm data-open-profile="${name}" data-spec-card="${specialty}">
        <img src="${image}" alt="${name}" loading="lazy" onerror="this.style.display='none'"/>
        <div class="visit-body"><b>${name}</b><small>Sample profile · rating unverified</small>
        <span class="tag">${specialty}</span><div class="visit-foot"><span>$${fee} sample fee</span>
        <button class="tap" data-book-doctor="${name}">Request</button></div></div></article>`;
    }).join('') || '<p class="muted">No profiles are available yet.</p>';

    grid.innerHTML = result.data.map(doctor=>{
      const name = escapeHtml(doctor.name);
      const specialty = escapeHtml(doctor.specialty || 'General');
      const rating = Number(doctor.rating);
      const ratingLabel = Number.isFinite(rating) ? rating.toFixed(1) : 'Not rated';
      const experience = escapeHtml(doctor.experience || 'Not listed');
      const fee = escapeHtml(doctor.consultationFee ?? 'Not listed');
      const image = DOCTOR_IMAGES[doctor.name] || '';
      return `<article class="doc-card tilt tap reveal visible" data-tilt data-spec-card="${specialty}" data-name="${name}">
        <div class="doc-media"><img src="${image}" alt="${name}" loading="lazy" onerror="this.style.display='none'"/>
        <span class="online orange">● Sample listing</span><button class="heart tap ${saved.has(doctor.name)?'saved':''}" data-save="${name}" aria-label="Save ${name}">♥</button></div>
        <div class="doc-body"><small class="spec-tag">${specialty}</small><h3>${name}</h3>
        <p>Sample rating ${ratingLabel} · ${experience}</p><p class="fee">$${fee} <span>/session · sample price</span></p>
        <div class="doc-btns"><button class="btn-primary tap" data-book-doctor="${name}">Book Now</button>
        <button class="btn-ghost tap" data-open-profile="${name}">Profile</button>
        <button class="btn-ghost tap" data-chat-doctor="${name}" aria-label="Ask the AI assistant about ${name}">💬</button></div></div>
      </article>`;
    }).join('');

    $('#docCount').textContent = result.data.length;
    $('#noDocs').classList.toggle('hidden', result.data.length > 0);
    bindTilt();
    syncSaved();
    applyFilters();
  }catch(error){
    console.error('Doctor directory load failed:', error);
    grid.innerHTML = '<p class="empty">The doctor directory is temporarily unavailable. Please try again later.</p>';
    $('#docCount').textContent = 'Unavailable';
  }
}

/* ---------- booking modal ---------- */
let bookingDoctor = 'Dr. Weber Micheal', bookingSlot='Today 2:00 PM', bookingType='Video appointment request';
function bookingDate(slot){
  const today = new Date();
  const requestedDay = slot.split(/\s+/)[0].toLowerCase();
  const weekdays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const targetDay = weekdays.findIndex(day => day === requestedDay.slice(0, 3));
  const offset = requestedDay === 'today' || targetDay < 0
    ? 0
    : (targetDay - today.getDay() + 7) % 7;
  today.setDate(today.getDate() + offset);
  return `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
}
const bModal = $('#bookingModal');
function openBooking(name){
  bookingDoctor = name || 'Dr. Weber Micheal';
  const d = DOCTORS[bookingDoctor] || {spec:'General', rating:'Sample', fee:0};
  $('#bookingTitle').textContent = 'Book '+bookingDoctor;
  $('#bookingSub').textContent = `${d.spec} · sample price $${d.fee}/session · confirm availability with provider`;
  bModal.classList.add('open'); bModal.setAttribute('aria-hidden','false');
}
function closeBooking(){ bModal.classList.remove('open'); bModal.setAttribute('aria-hidden','true'); }
document.addEventListener('click', e=>{
  const b = e.target.closest('[data-book-doctor]');
  if(b) openBooking(b.dataset.bookDoctor);
  if(e.target.closest('[data-toast]')) toast(e.target.closest('[data-toast]').dataset.toast);
});
$('#closeBooking')?.addEventListener('click', closeBooking);
bModal?.addEventListener('click', e=>{ if(e.target===bModal) closeBooking(); });
$$('#slotGrid button').forEach(s=>s.addEventListener('click', ()=>{ $$('#slotGrid button').forEach(x=>x.classList.remove('active')); s.classList.add('active'); bookingSlot=s.textContent.trim(); }));
$$('.type-row button').forEach(t=>t.addEventListener('click', ()=>{ $$('.type-row button').forEach(x=>x.classList.remove('active')); t.classList.add('active'); bookingType=t.dataset.type; }));
async function getProfile(token){
  const response = await fetch(`${API_BASE_URL}/api/profile`, {
    headers:{'Authorization':`Bearer ${token}`},
  });
  const result = await response.json();
  if(!response.ok) throw Object.assign(new Error(result.message || 'Could not verify your account'), {status:response.status});
  return result;
}

function populatePatientProfile(profile){
  $('#profileName').value = profile.name || '';
  $('#profileEmail').value = profile.email || '';
  $('#profilePhone').value = profile.phone || '';
  $('#profileGender').value = profile.gender || '';
  $('#profileAge').value = profile.age ?? '';
  $('#profileHeightFeet').value = profile.heightFeet ?? '';
  $('#profileHeightInches').value = profile.heightInches ?? '';
  $('#profileWeight').value = profile.weight ?? '';
  $('#profileBloodGroup').value = profile.bloodGroup || '';
  $('#profileConditions').value = Array.isArray(profile.medicalConditions)
    ? profile.medicalConditions.join(', ')
    : '';
  const emergencyContact = profile.emergencyContact || {};
  $('#profileEmergencyName').value = emergencyContact.name || '';
  $('#profileEmergencyRelationship').value = emergencyContact.relationship || '';
  $('#profileEmergencyPhone').value = emergencyContact.phone || '';
}

$('#patientProfileForm')?.addEventListener('input', ()=>{
  $('#profileSaveMessage').textContent = '';
  $('#profileSaveMessage').classList.remove('is-error', 'is-success');
});

$('#patientProfileForm')?.addEventListener('submit', async event=>{
  event.preventDefault();
  const form = event.currentTarget;
  if(!(form instanceof HTMLFormElement) || !form.reportValidity()) return;

  const button = $('#profileSaveButton');
  const message = $('#profileSaveMessage');
  const originalText = button.textContent;
  const emergencyName = $('#profileEmergencyName').value.trim();
  const emergencyRelationship = $('#profileEmergencyRelationship').value.trim();
  const emergencyPhone = $('#profileEmergencyPhone').value.trim();
  const hasEmergencyContact = Boolean(emergencyName || emergencyRelationship || emergencyPhone);
  const name = $('#profileName').value.trim();
  if(!name){
    message.textContent = 'Please enter your name.';
    message.classList.add('is-error');
    $('#profileName').focus();
    return;
  }
  const update = {
    name,
    phone: $('#profilePhone').value.trim() || null,
    gender: $('#profileGender').value || null,
    age: $('#profileAge').value ? Number($('#profileAge').value) : null,
    heightFeet: $('#profileHeightFeet').value ? Number($('#profileHeightFeet').value) : null,
    heightInches: $('#profileHeightInches').value ? Number($('#profileHeightInches').value) : null,
    weight: $('#profileWeight').value || null,
    bloodGroup: $('#profileBloodGroup').value || null,
    medicalConditions: $('#profileConditions').value
      .split(/[,\n]/)
      .map(condition=>condition.trim())
      .filter(Boolean),
    emergencyContact: hasEmergencyContact
      ? {name:emergencyName, relationship:emergencyRelationship, phone:emergencyPhone}
      : null,
  };

  button.disabled = true;
  button.textContent = 'Saving…';
  message.textContent = '';
  message.classList.remove('is-error', 'is-success');
  try{
    const response = await fetchWithAuth('/api/profile', {
      method:'PUT',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(update),
    });
    const result = await response.json();
    if(!response.ok) throw new Error(result.message || 'Could not save your profile.');
    $('#accountName').textContent = update.name || $('#profileEmail').value;
    message.textContent = 'Your profile has been saved.';
    message.classList.add('is-success');
  }catch(error){
    console.error('Profile save failed:', error);
    message.textContent = error instanceof Error ? error.message : 'Could not save your profile. Please try again.';
    message.classList.add('is-error');
  }finally{
    button.disabled = false;
    button.textContent = originalText;
  }
});

$('#signOutBtn')?.addEventListener('click', ()=>{
  localStorage.removeItem(AUTH_TOKEN_KEY);
  sessionStorage.removeItem(AUTH_SESSION_KEY);
  window.location.replace('/');
});

async function initializeAuth(){
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if(!token || sessionStorage.getItem(AUTH_SESSION_KEY) !== 'true'){
    window.location.replace('/index.html?login=required');
    return;
  }
  try{
    const user = await getProfile(token);
    if(user.role !== 'patient'){
      localStorage.removeItem(AUTH_TOKEN_KEY);
      sessionStorage.removeItem(AUTH_SESSION_KEY);
      window.location.replace('/index.html?message=forbidden');
      return;
    }
    populatePatientProfile(user);
    $('#accountName').textContent = user.name || user.email;
    $('#signOutBtn').hidden = false;
    document.body.classList.remove('auth-required');
    loadDoctors();
    loadAppointments();
  }catch(error){
    if(error.status === 401 || error.status === 404){
      localStorage.removeItem(AUTH_TOKEN_KEY);
      sessionStorage.removeItem(AUTH_SESSION_KEY);
      window.location.replace('/index.html?message=expired');
      return;
    }
    console.error('Account verification failed:', error);
    window.location.replace('/index.html?message=unavailable');
  }
}

async function fetchWithAuth(path, options = {}){
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if(!token) throw new Error('Please sign in to continue.');
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers:{...options.headers, 'Authorization':`Bearer ${token}`},
  });
  if(response.status === 401){
    localStorage.removeItem(AUTH_TOKEN_KEY);
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    window.location.replace('/index.html?message=expired');
  }
  return response;
}

async function loadAppointments(){
  const appointmentList = $('#apptList');
  try{
    const response = await fetchWithAuth('/api/cura/appointments');
    const result = await response.json();
    if(!response.ok) throw new Error(result.message || 'Could not load appointments');
    if(!result.data.length){
      appointmentList.innerHTML = '<p class="muted">No appointments yet. Book with a sample directory profile to create a request.</p>';
      $('#scheduleList').innerHTML = '<li><div><b>No appointment requests yet</b><small>Your saved requests will appear here.</small></div></li>';
      return;
    }

    appointmentList.innerHTML = result.data.map(appointment=>{
      const name = escapeHtml(appointment.doctorName);
      const doctor = DOCTORS[appointment.doctorName];
      const image = DOCTOR_IMAGES[appointment.doctorName] || '';
      return `<article class="appt tilt tap reveal visible" data-tilt-sm>
        <img src="${image}" alt="${name}" loading="lazy" onerror="this.style.display='none'"/>
        <div class="appt-main"><h3>${name}</h3>
        <p>${escapeHtml(appointment.specialty || 'Specialty not listed')} · ${escapeHtml(appointment.type || 'Visit')} · ${escapeHtml(appointment.status || 'upcoming')}</p>
        <div class="tasks"><span>${escapeHtml(appointment.date)} · ${escapeHtml(appointment.time || '')}</span><b>Request saved</b></div>
        <small class="tag">${doctor ? 'Sample directory profile · verify provider details' : 'Appointment request'}</small></div>
        <div class="appt-side"><button class="icon-btn tap" data-chat-doctor="${name}" aria-label="Ask the AI assistant about ${name}">💬</button>
        <button class="btn-primary tap sm" data-video-doctor="${name}">Video options</button></div>
      </article>`;
    }).join('');
    $('#scheduleList').innerHTML = result.data.slice(0, 4).map(appointment=>
      `<li><span class="ic">📅</span><div><b>${escapeHtml(appointment.doctorName)}</b>
      <small>${escapeHtml(appointment.date)} · ${escapeHtml(appointment.time || '')} · ${escapeHtml(appointment.status || 'upcoming')}</small></div></li>`
    ).join('');
    bindTilt();
  }catch(error){
    console.error('Appointment list load failed:', error);
    appointmentList.innerHTML = '<p class="muted">Could not load appointments. Please refresh and try again.</p>';
  }
}

$('#confirmBooking')?.addEventListener('click', async ()=>{
  const button = $('#confirmBooking');
  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = 'Saving booking…';

  try{
    const doctor = DOCTORS[bookingDoctor] || {spec:'General'};
    const response = await fetchWithAuth('/api/cura/appointments', {
      method:'POST',
      headers:{
        'Content-Type':'application/json',
      },
      body:JSON.stringify({
        doctorId:doctor.id,
        date:bookingDate(bookingSlot),
        time:bookingSlot,
        type:bookingType,
      }),
    });
    const result = await response.json();
    if(!response.ok) throw new Error(result.message || 'Could not save your booking');

    closeBooking();
    toast(`✅ Booking request saved · ${bookingDoctor} · ${bookingSlot}`);
    loadAppointments();
  }catch(error){
    console.error('Appointment booking failed:', error);
    toast(error instanceof Error ? error.message : 'Booking failed. Please try again.');
  }finally{
    button.disabled = false;
    button.textContent = originalText;
  }
});

/* ---------- chat ---------- */
const chatBody = $('#chatBody');
const chatMessages = [];
function pushChat(who, text){
  const d = document.createElement('div');
  d.className = 'msg '+who;
  d.append(document.createTextNode(text));
  const time = document.createElement('span');
  time.className = 'time';
  time.textContent = `${new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}${who==='out'?' ✓':''}`;
  d.append(time);
  chatBody.appendChild(d); chatBody.scrollTop = chatBody.scrollHeight;
}

async function sendChatMessage(text){
  const input = $('#chatText');
  const submit = $('#chatForm button[type="submit"]');
  input.disabled = true;
  submit.disabled = true;
  pushChat('out', text);
  chatMessages.push({role:'user', content:text});
  try{
    const response = await fetchWithAuth('/api/chat', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({messages:chatMessages.slice(-12)}),
    });
    const result = await response.json();
    if(!response.ok) throw new Error(result.message || 'The assistant could not respond');
    const completion = result.data?.completion;
    if(typeof completion !== 'string' || !completion.trim()) throw new Error('The assistant returned an empty response');
    chatMessages.push({role:'assistant', content:completion});
    pushChat('in', completion);
  }catch(error){
    console.error('AI assistant request failed:', error);
    pushChat('in', 'Sorry, I could not reach the assistant right now. Please try again later.');
    toast(error instanceof Error ? error.message : 'Chat request failed');
  }finally{
    input.disabled = false;
    submit.disabled = false;
    input.focus();
  }
}

$('#chatForm')?.addEventListener('submit', e=>{
  e.preventDefault();
  const v = $('#chatText').value.trim(); if(!v) return;
  $('#chatText').value='';
  sendChatMessage(v);
});
$$('[data-quick]').forEach(q=>q.addEventListener('click', ()=> sendChatMessage(q.dataset.quick)));
document.addEventListener('click', e=>{
  const c = e.target.closest('[data-chat-doctor]');
  if(!c) return;
  const name = c.dataset.chatDoctor;
  const d = DOCTORS[name];
  document.getElementById('chat')?.scrollIntoView({behavior:'smooth'});
  if(d) sendChatMessage(`I have a general question about the ${d.spec} specialty.`);
});

/* ---------- profile ---------- */
document.addEventListener('click', e=>{
  const p = e.target.closest('[data-open-profile]');
  if(!p) return;
  const name = p.dataset.openProfile, d = DOCTORS[name];
  if(d){
    $('#profName').textContent = name;
    $('#profImg').src = d.img;
    $('#doctor-profile .spec-tag').textContent = d.spec;
    $('#doctor-profile .fee.big').innerHTML = `$${escapeHtml(d.fee)} <span>/sample session</span>`;
    $('#doctor-profile .prof-stats div:nth-child(1) b').textContent = d.experience || 'Not listed';
    $('#doctor-profile .prof-stats div:nth-child(2) b').textContent = d.rating || 'Not rated';
    $('#tab-info').textContent = 'Sample profile from the MediMate directory. This profile, its rating, and listed fee have not been independently verified. Confirm the provider’s credentials, price, and availability before making care decisions.';
    $('#tab-avail').textContent = d.availability || 'Contact the provider to confirm availability.';
    $('#tab-edu').textContent = 'Education and credentials have not been verified by MediMate.';
    document.getElementById('doctor-profile')?.scrollIntoView({behavior:'smooth'});
    toast('👤 Sample profile · verify provider details before booking');
  }
});
$$('.tabs button').forEach(t=>t.addEventListener('click', ()=>{
  $$('.tabs button').forEach(x=>x.classList.remove('active')); t.classList.add('active');
  ['info','avail','edu'].forEach(k=> $('#tab-'+k)?.classList.toggle('hidden', k!==t.dataset.tab));
}));

/* ---------- days ---------- */
$$('#dayStrip .day').forEach(d=>d.addEventListener('click', ()=>{
  $$('#dayStrip .day').forEach(x=>x.classList.remove('active')); d.classList.add('active');
  toast('📅 Selected '+d.dataset.day);
}));

/* Video visits require an appointment; this site has no live-call provider. */
function openVideo(name){
  openBooking(name);
  toast('Choose Video in the booking options. Live calls are not available yet.');
}
document.addEventListener('click', e=>{ if(e.target.closest('[data-video-doctor]')) openVideo(e.target.closest('[data-video-doctor]').dataset.videoDoctor); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape') closeBooking(); });

/* ---------- counters ---------- */
(() => {
  const els = $$('[data-count]');
  const o = new IntersectionObserver(es=>es.forEach(en=>{
    if(!en.isIntersecting) return; o.unobserve(en.target);
    const end = +en.target.dataset.count, t0 = performance.now();
    (function tick(t){ const p = Math.min(1,(t-t0)/1400); en.target.textContent = Math.floor(end*(1-Math.pow(1-p,3))).toLocaleString()+'+'; if(p<1) requestAnimationFrame(tick); })(t0);
  }));
  els.forEach(e=>o.observe(e));
})();

/* ---------- newsletter ---------- */
$('#newsForm')?.addEventListener('submit', e=>{
  e.preventDefault();
  const v = $('#newsEmail').value.trim();
  toast(v ? `💜 Health tips will be sent to ${v}` : 'Please enter your email first');
  if(v) $('#newsEmail').value = '';
});

initializeAuth();
