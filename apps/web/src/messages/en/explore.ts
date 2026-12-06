/** Destinations, trip ideas, deals/rewards/help page headings and the help center UI. */
const explore = {
  pages: {
    destinations: {
      title: "Destinations",
      intro: "Pick a city to see all its hotels, or start from a trip idea below.",
      cities: "All cities",
      ideas: "Trip ideas by theme",
      ideasIntro: "Search every city by travel style, then refine the filters on the results page.",
    },
    deals: {
      title: "Deals",
      intro:
        "Early-bird, last-minute, long-stay and promo-code discounts. We apply the best deal for you automatically (one deal at a time). The final price depends on your dates.",
    },
    help: {
      title: "Help center",
      intro: "Frequently asked questions about booking, payments, cancellation, deals and points.",
    },
    rewards: {
      title: "Rewards",
      intro: "The more you stay, the more you earn. Collect points on every stay and use them as a discount next time.",
      how: "Tiers and how to earn points",
      rule1:
        "Points arrive after check-out, based on the amount actually paid (after discounts) and your tier at that time.",
      rule2: "Your tier is based on all the points you've ever earned — spending points never lowers it.",
      rule3: "Use points as a discount when booking: 1 point = ฿1, at least {min} points at a time and up to {max}% of the price.",
      rule4: "If you cancel or don't pay in time, the points you used go straight back to your account.",
    },
    wishlist: {
      title: "Wishlist",
      intro: "Hotels you've saved, grouped into lists by trip.",
    },
  },
  destinations: {
    loading: "Loading destinations",
    error: "Couldn't load destinations right now",
    retrying: "Retrying…",
    empty: "No hotels yet. Check back soon.",
    hotels: "{count, plural, one {# hotel} other {# hotels}}",
    from: "from {price}",
  },
  ideas: {
    loading: "Loading trip ideas",
    pool: { title: "Beach and pool", body: "Stays with a pool — relax all day" },
    family: { title: "Family trip", body: "Rooms for 4 or more" },
    breakfast: { title: "Breakfast included", body: "Start sightseeing without hunting for a café" },
    parking: { title: "Road trip", body: "Stays with parking" },
    wifi: { title: "Work while you travel", body: "Wi-Fi ready — great for a workation" },
    topRated: { title: "Top rated", body: "Review score 4.5 or higher" },
  },
  help: {
    search: "Search questions",
    placeholder: "Search, e.g. cancel, refund, points",
    found: "{count, plural, one {# question found} other {# questions found}}",
    none: "No matching questions",
    sections: "Question categories",
    noneHint: "Try other words, or message the team from your booking page.",
    clear: "Clear search",
    contactTitle: "Still need help?",
    contactBody:
      "You can message the team from your booking details page. The hotel's team can see your booking and will reply on the same page.",
    contactCta: "Go to my bookings",
  },
};

export default explore;
