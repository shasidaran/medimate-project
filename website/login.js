const $ = (selector, context = document) => context.querySelector(selector);
const API_BASE_URL = 'https://medimate-backend-production-c70f6986.up.railway.app';
const AUTH_TOKEN_KEY = 'medimate_auth_token';
const AUTH_SESSION_KEY = 'medimate_authenticated_tab';
let authMode = 'login';
let emailTouched = false;

sessionStorage.removeItem(AUTH_SESSION_KEY);

function isValidAuthEmail(value){
  const email = value.trim().toLowerCase();
  const [localPart, ...domainParts] = email.split('@');
  const domain = domainParts.join('@');
  if(
    email.length > 255 ||
    domainParts.length !== 1 ||
    localPart.length > 64 ||
    !/^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/i.test(localPart) ||
    domain.length > 253
  ) return false;

  const labels = domain.split('.');
  return labels.length >= 2 &&
    labels.every(label =>
      label.length <= 63 &&
      /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label)
    ) &&
    /[a-z]/i.test(labels[labels.length - 1]);
}

function updateEmailFeedback(){
  const input = $('#authEmail');
  const feedback = $('#authEmailFeedback');
  const email = input.value.trim();
  const valid = isValidAuthEmail(email);
  input.classList.toggle('is-valid', emailTouched && valid);
  input.classList.toggle('is-invalid', emailTouched && !valid);
  feedback.classList.toggle('hidden', !emailTouched);
  feedback.classList.toggle('is-valid', valid);
  feedback.classList.toggle('is-invalid', !valid);
  feedback.textContent = valid ? 'Valid email address' : 'Enter a valid email address.';
}

function updatePasswordRules(){
  const input = $('#authPassword');
  const password = input.value;
  const showRules = authMode === 'signup' || password.length > 0 || document.activeElement === input;
  const rules = $('#authPasswordRules');
  rules.classList.toggle('hidden', !showRules);
  $('#authPasswordHint').classList.toggle('hidden', !showRules || authMode === 'signup');
  const valid = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9\s]/.test(password),
  };
  Object.entries(valid).forEach(([rule, isValid])=>{
    const item = $(`[data-rule="${rule}"]`);
    item.classList.toggle('is-valid', isValid);
    item.classList.toggle('is-invalid', !isValid);
    $('.password-rule-icon', item).textContent = isValid ? '✓' : '✕';
  });
}

function setAuthMode(mode){
  authMode = mode;
  const isSignup = mode === 'signup';
  $('#authTitle').textContent = isSignup ? 'Create your account' : 'Welcome back';
  $('#authDescription').textContent = isSignup
    ? 'Create your MediMate account'
    : 'Sign in to your MediMate account';
  $('#authNameField').classList.toggle('hidden', !isSignup);
  $('#authName').required = isSignup;
  $('#authPassword').minLength = isSignup ? 8 : 1;
  if(isSignup){
    $('#authPassword').setAttribute('pattern', '(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\\s]).{8,}');
  }else{
    $('#authPassword').removeAttribute('pattern');
  }
  $('#authPassword').autocomplete = isSignup ? 'new-password' : 'current-password';
  $('#authPasswordRules').classList.toggle('hidden', !isSignup);
  updatePasswordRules();
  $('#authSubmit').textContent = isSignup ? 'Create account' : 'Sign in';
  $('#authSwitchText').textContent = isSignup ? 'Already have an account?' : 'New to MediMate?';
  $('#authModeToggle').textContent = isSignup ? 'Sign in' : 'Create an account';
  $('#authError').textContent = '';
}

async function getProfile(token){
  const response = await fetch(`${API_BASE_URL}/api/profile`, {
    headers:{'Authorization':`Bearer ${token}`},
  });
  const result = await response.json();
  if(!response.ok) throw Object.assign(new Error(result.message || 'Could not verify your account'), {status:response.status});
  return result;
}

$('#authModeToggle').addEventListener('click', ()=>{
  setAuthMode(authMode === 'login' ? 'signup' : 'login');
});

$('#authEmail').addEventListener('input', ()=>{
  emailTouched = true;
  updateEmailFeedback();
});
$('#authEmail').addEventListener('blur', ()=>{
  emailTouched = true;
  updateEmailFeedback();
});
$('#authEmail').addEventListener('invalid', ()=>{
  emailTouched = true;
  updateEmailFeedback();
});
$('#authPassword').addEventListener('input', updatePasswordRules);

$('#authForm').addEventListener('submit', async event=>{
  event.preventDefault();
  const button = $('#authSubmit');
  const originalText = button.textContent;
  const email = $('#authEmail').value.trim();
  const password = $('#authPassword').value;
  const name = $('#authName').value.trim();
  emailTouched = true;
  updateEmailFeedback();
  if(!isValidAuthEmail(email)){
    $('#authEmail').focus();
    return;
  }

  button.disabled = true;
  button.textContent = authMode === 'signup' ? 'Creating account…' : 'Signing in…';
  $('#authError').textContent = '';
  try{
    const response = await fetch(`${API_BASE_URL}/api/auth/${authMode === 'signup' ? 'register' : 'login'}`, {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(authMode === 'signup' ? {name, email, password} : {email, password}),
    });
    const result = await response.json();
    if(!response.ok || !result.token) throw new Error(result.message || 'Authentication failed');

    localStorage.setItem(AUTH_TOKEN_KEY, result.token);
    const user = await getProfile(result.token);
    if(user.role !== 'patient'){
      localStorage.removeItem(AUTH_TOKEN_KEY);
      throw new Error('This website is available to patient accounts.');
    }
    sessionStorage.setItem(AUTH_SESSION_KEY, 'true');
    window.location.assign('app.html');
  }catch(error){
    if(error.status === 401) localStorage.removeItem(AUTH_TOKEN_KEY);
    $('#authError').textContent = error instanceof Error ? error.message : 'Could not sign in. Please try again.';
  }finally{
    button.disabled = false;
    button.textContent = originalText;
  }
});

const pageMessage = new URLSearchParams(window.location.search).get('message');
if(pageMessage === 'expired'){
  $('#authError').textContent = 'Your session expired. Please sign in again.';
}else if(pageMessage === 'unavailable'){
  $('#authError').textContent = 'Could not verify your session. Check your connection and try again.';
}else if(pageMessage === 'forbidden'){
  $('#authError').textContent = 'This website is available to patient accounts.';
}
