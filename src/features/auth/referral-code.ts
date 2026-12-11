const storageKey = 'kurikira-referral-code';
let unsavedReferralCode: string | undefined;

function normalizeReferralCode(code: string | null) {
  return code && /^[a-f0-9]{24}$/i.test(code) ? code.toLowerCase() : undefined;
}

export function referralCodeFromUrl() {
  return normalizeReferralCode(new URLSearchParams(window.location.search).get('ref'));
}

export function saveReferralCodeFromUrl() {
  const code = referralCodeFromUrl();
  if (!code) return;

  try {
    window.localStorage.setItem(storageKey, code);
  } catch {
    unsavedReferralCode = code;
  }
}

export function registrationReferralCode() {
  if (unsavedReferralCode) return unsavedReferralCode;
  try {
    return normalizeReferralCode(window.localStorage.getItem(storageKey));
  } catch {
    return undefined;
  }
}
