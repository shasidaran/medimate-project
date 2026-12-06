export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;

  const email = value.trim().toLowerCase();
  const [localPart, ...domainParts] = email.split('@');
  const domain = domainParts.join('@');
  if (
    email.length > 255 ||
    domainParts.length !== 1 ||
    localPart.length > 64 ||
    !/^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/i.test(localPart) ||
    domain.length > 253
  ) {
    return null;
  }

  const labels = domain.split('.');
  if (
    labels.length < 2 ||
    labels.some(label =>
      label.length > 63 ||
      !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label)
    ) ||
    !/[a-z]/i.test(labels[labels.length - 1])
  ) {
    return null;
  }

  return email;
}

export function isRegistrationPasswordValid(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 8 &&
    /[A-Z]/.test(value) &&
    /[0-9]/.test(value) &&
    /[^A-Za-z0-9\s]/.test(value) &&
    Buffer.byteLength(value, 'utf8') <= 72
  );
}
