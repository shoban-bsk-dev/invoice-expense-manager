function emailToName(email) {
  if (!email) return '';
  const local = String(email).split('@')[0] || '';
  return local.replace(/[._-]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function getDisplayName(user) {
  if (!user) return 'User';
  if (user.name) return user.name;
  const n = emailToName(user.email);
  if (!n) return 'User';
  return n.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getInitials(user) {
  const name = getDisplayName(user);
  const parts = name.split(' ').filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}