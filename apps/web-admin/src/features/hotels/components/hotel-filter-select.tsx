"use client";

import { Button } from "@booking/ui/components/button";
import { SelectField } from "@booking/ui/components/select-field";
import { useAdminHotels } from "../hooks";

const ALL_HOTELS = "all";

/** Staff see their own hotels here; 50 covers every real chain we manage. */
const HOTEL_OPTIONS_QUERY = { status: "all", dir: "asc", page: 1, pageSize: 50 } as const;

/** "ทุกโรงแรม" + the hotels the signed-in user can see; `undefined` = all hotels. */
export function HotelFilterSelect({
  id,
  value,
  onChange,
  className = "w-48",
}: {
  id?: string;
  value: string | undefined;
  onChange: (hotelId: string | undefined) => void;
  className?: string;
}) {
  const hotels = useAdminHotels(HOTEL_OPTIONS_QUERY);
  const options = [
    { value: ALL_HOTELS, label: "ทุกโรงแรม" },
    ...(hotels.data?.items.map((h) => ({ value: h.id, label: h.name })) ?? []),
  ];
  // Without this an admin only sees "ทุกโรงแรม" and can't tell why the hotels are missing
  const errorId = id ? `${id}-error` : undefined;

  return (
    <div className="space-y-1">
      <SelectField
        id={id}
        className={className}
        options={options}
        value={value ?? ALL_HOTELS}
        onValueChange={(next) => onChange(next === ALL_HOTELS ? undefined : next)}
        aria-describedby={hotels.isError ? errorId : undefined}
      />
      {hotels.isError && (
        <p id={errorId} role="alert" className="flex items-center gap-1 text-sm text-destructive">
          โหลดรายชื่อโรงแรมไม่สำเร็จ
          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto px-0"
            disabled={hotels.isFetching}
            onClick={() => void hotels.refetch()}
          >
            ลองใหม่
          </Button>
        </p>
      )}
    </div>
  );
}
