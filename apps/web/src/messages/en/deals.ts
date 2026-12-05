const deals = {
  types: {
    EARLY_BIRD: "Early bird",
    LAST_MINUTE: "Last minute",
    LONG_STAY: "Long stay",
    CODE: "Promo code",
  },
  conditions: {
    minDaysAhead: "Book {days, plural, one {# day} other {# days}} or more ahead",
    maxDaysAhead: "Stay within {days, plural, one {# day} other {# days}}",
    minNights: "Stay {nights} nights or more",
    validUntil: "Book by {date}",
    any: "Valid for any stay",
  },
  loading: "Loading deals",
  error: "Couldn't load deals right now",
  retrying: "Retrying…",
  empty: "No deals right now",
  emptyHint: "Check back later, or search stays at regular prices for now.",
  findStays: "Find a stay",
  percentOff: "{percent}% off",
  useCode: "Use code <b>{code}</b> when booking",
  from: "From",
  regularPrice: "Regular price",
  perNight: "/ night",
};

export default deals;
