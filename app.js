/* ============================================================
   OTP Authenticator — app.js
   ============================================================ */

const API_URL = 'https://auth.nexttoppers.com/auth/check-user';

/* Retrieve or set a fixed device ID */
let deviceId = localStorage.getItem('device_id');
if (!deviceId) {
  deviceId = 'c8143026-e229-45c6-9f03-f08773b393dc';
  localStorage.setItem('device_id', deviceId);
}

/* Fixed request headers */
const FIXED_HEADERS = {
  'Accept':          'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
  'app_id':          '1770981347',
  'Content-Type':    'application/json',
  'Origin':          'https://nexttoppers.com',
  'platform':        '3',
  'Referer':         'https://nexttoppers.com/',
  'user_id':         '0',
  'Version':         '1',
  'User-Agent':      'Mozilla/5.0 (X11; Linux x86_64; rv:151.0) Gecko/20100101 Firefox/151.0'
};

/* ---- DOM references ---- */
const mobileInput   = document.getElementById('mobileInput');
const getBtn        = document.getElementById('getBtn');
const errorMsg      = document.getElementById('errorMsg');
const errorText     = document.getElementById('errorText');
const otpResult     = document.getElementById('otpResult');
const otpDigits     = document.getElementById('otpDigits');
const otpStatusText = document.getElementById('otpStatusText');
const cooldownWrap  = document.getElementById('cooldownWrap');
const cooldownSec   = document.getElementById('cooldownSec');
const cooldownFill  = document.getElementById('cooldownFill');
const debugArea     = document.getElementById('debugArea');
const copyBtn       = document.getElementById('copyBtn');
const copyLabel     = document.getElementById('copyLabel');
const clearBtn      = document.getElementById('clearBtn');

/* ---- State ---- */
let cooldownTimer = null;
let remaining     = 0;

/* ---- Helpers ---- */

function showError(msg) {
  errorText.textContent = msg;
  errorMsg.classList.add('show');
}

function hideError() {
  errorMsg.classList.remove('show');
}

function clearOTP() {
  otpResult.classList.remove('show');
  otpDigits.textContent = '——————';
}

function resetBtn() {
  getBtn.innerHTML = `
    <i class="ti ti-send" aria-hidden="true"></i>
    <span id="getBtnLabel">Send OTP</span>
  `;
}

function stopCooldown() {
  if (cooldownTimer) {
    clearInterval(cooldownTimer);
    cooldownTimer = null;
  }
  cooldownWrap.classList.remove('show');
  getBtn.disabled = false;
  resetBtn();
}

function startCooldown() {
  remaining = 60;
  getBtn.disabled = true;
  cooldownWrap.classList.add('show');
  cooldownFill.style.width = '100%';
  cooldownSec.textContent  = '60s';

  cooldownTimer = setInterval(() => {
    remaining--;
    cooldownSec.textContent  = remaining + 's';
    cooldownFill.style.width = (remaining / 60 * 100) + '%';
    if (remaining <= 0) stopCooldown();
  }, 1000);
}

/* ---- Core: fetch OTP ---- */

async function getOTP() {
  const mobile = mobileInput.value.trim();

  /* Validate */
  if (!mobile || mobile.length !== 10 || !/^\d+$/.test(mobile)) {
    showError('Please enter a valid 10-digit mobile number');
    mobileInput.focus();
    return;
  }

  hideError();
  stopCooldown();
  clearOTP();

  /* Loading state */
  getBtn.disabled  = true;
  getBtn.innerHTML = `<span class="spinner"></span><span>Sending...</span>`;

  const body = JSON.stringify({
    device_id:        deviceId,
    mobile:           mobile,
    mobile_otp_login: 1,
    otp:              ''
  });

  try {
    const res  = await fetch(API_URL, { method: 'POST', headers: FIXED_HEADERS, body });
    const data = await res.json();

    /* Debug output */
    debugArea.textContent = JSON.stringify(data, null, 2);
    debugArea.classList.add('show');

    const otp = data?.data?.otp || data?.otp;

    if (otp) {
      otpDigits.textContent    = otp;
      otpStatusText.textContent = data.message || 'OTP generated successfully';
      otpResult.classList.add('show');
      startCooldown();
    } else {
      showError(data.message || 'Failed to get OTP. Please try again.');
      getBtn.disabled = false;
    }
  } catch (err) {
    console.error('Network error:', err);
    showError('Network error: ' + err.message);
    debugArea.textContent = 'Error: ' + err.message;
    debugArea.classList.add('show');
    getBtn.disabled = false;
  } finally {
    resetBtn();
  }
}

/* ---- Copy OTP ---- */

function copyOTP() {
  const otp = otpDigits.textContent;
  if (!otp || otp.includes('—')) return;

  navigator.clipboard.writeText(otp)
    .then(() => {
      copyLabel.textContent = 'Copied!';
      copyBtn.querySelector('.ti').className = 'ti ti-check';
      setTimeout(() => {
        copyLabel.textContent = 'Copy OTP';
        copyBtn.querySelector('.ti').className = 'ti ti-copy';
      }, 2200);
    })
    .catch(() => {
      alert('Copy manually: ' + otp);
    });
}

/* ---- Event listeners ---- */

getBtn.addEventListener('click', getOTP);
copyBtn.addEventListener('click', copyOTP);
clearBtn.addEventListener('click', clearOTP);

mobileInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') getOTP();
});

mobileInput.addEventListener('input', e => {
  /* Strip non-digits, cap at 10 characters */
  e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
  if (errorMsg.classList.contains('show')) hideError();
});
