import type { Locale } from "next-intl";
import enAuth from "./en/auth";
import enBookings from "./en/bookings";
import enCommon from "./en/common";
import enDeals from "./en/deals";
import enExplore from "./en/explore";
import enHome from "./en/home";
import enHotels from "./en/hotels";
import enPayments from "./en/payments";
import enRewards from "./en/rewards";
import enSupport from "./en/support";
import enWishlists from "./en/wishlists";
import thAuth from "./th/auth";
import thBookings from "./th/bookings";
import thCommon from "./th/common";
import thDeals from "./th/deals";
import thExplore from "./th/explore";
import thHome from "./th/home";
import thHotels from "./th/hotels";
import thPayments from "./th/payments";
import thRewards from "./th/rewards";
import thSupport from "./th/support";
import thWishlists from "./th/wishlists";

/**
 * UI copy, one file per namespace in messages/en and messages/th (Thai files are typed against the
 * English ones, so a missing key fails typecheck). English is the source of the key shape.
 */
const en = {
  common: enCommon,
  home: enHome,
  auth: enAuth,
  hotels: enHotels,
  bookings: enBookings,
  payments: enPayments,
  support: enSupport,
  wishlists: enWishlists,
  rewards: enRewards,
  deals: enDeals,
  explore: enExplore,
};

const th: Messages = {
  common: thCommon,
  home: thHome,
  auth: thAuth,
  hotels: thHotels,
  bookings: thBookings,
  payments: thPayments,
  support: thSupport,
  wishlists: thWishlists,
  rewards: thRewards,
  deals: thDeals,
  explore: thExplore,
};

export type Messages = typeof en;

export function messagesFor(locale: Locale): Messages {
  return locale === "en" ? en : th;
}
