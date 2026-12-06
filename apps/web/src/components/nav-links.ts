/** Main navigation (header). Labels are keys in the `common.nav` messages. */
export const MAIN_NAV = [
  { href: "/hotels", label: "hotels" },
  { href: "/destinations", label: "destinations" },
  { href: "/deals", label: "deals" },
  { href: "/rewards", label: "rewards" },
] as const;

export const FOOTER_NAV = [
  {
    title: "findStays",
    links: [
      { href: "/hotels", label: "allHotels" },
      { href: "/destinations", label: "destinations" },
      { href: "/deals", label: "deals" },
    ],
  },
  {
    title: "myAccount",
    links: [
      { href: "/account/bookings", label: "myBookings" },
      { href: "/wishlist", label: "wishlist" },
      { href: "/rewards", label: "rewards" },
      { href: "/account", label: "accountDetails" },
    ],
  },
  {
    title: "help",
    links: [
      { href: "/help", label: "helpCenter" },
      { href: "/help#cancellation", label: "cancellationPolicy" },
      { href: "/help#payment", label: "payment" },
    ],
  },
] as const;
