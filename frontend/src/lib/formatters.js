export const formatIndianNumber = (num) => {
  if (!num && num !== 0) return '';
  const parsed = Number(num);
  
  if (parsed >= 10000000) {
    return `₹${(parsed / 10000000).toFixed(2)}Cr`;
  } else if (parsed >= 100000) {
    return `₹${(parsed / 100000).toFixed(2)}L`;
  } else if (parsed >= 1000) {
    return `₹${(parsed / 1000).toFixed(1)}k`;
  }
  return `₹${parsed.toFixed(0)}`;
};
