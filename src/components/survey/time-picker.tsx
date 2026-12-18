"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const hours = Array.from({ length: 12 }, (_, index) => String(index + 1));
const minutes = Array.from({ length: 12 }, (_, index) => String(index * 5).padStart(2, "0"));

type Parts = { hour: string; minute: string; period: "AM" | "PM" };

const toParts = (value: string | undefined): Parts | null => {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) return null;
  const [hh = 0, mm = 0] = value.split(":").map(Number);
  return {
    hour: String(hh % 12 === 0 ? 12 : hh % 12),
    minute: String(mm).padStart(2, "0"),
    period: hh >= 12 ? "PM" : "AM",
  };
};

const toValue = ({ hour, minute, period }: Parts) => {
  const base = Number(hour) % 12;
  const hh = period === "PM" ? base + 12 : base;
  return `${String(hh).padStart(2, "0")}:${minute}`;
};

/** Hour, minute and AM/PM dropdowns. Stores a 24-hour "HH:MM" string. */
export function TimePicker({
  id,
  label,
  value,
  onChange,
  invalid,
  describedBy,
  disabled,
}: {
  id: string;
  label: string;
  value: string | undefined;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
  disabled?: boolean;
}) {
  const parts = toParts(value);
  const update = (changes: Partial<Parts>) =>
    onChange(toValue({ hour: "9", minute: "00", period: "AM", ...parts, ...changes }));

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-describedby={describedBy}>
      <Select
        value={parts?.hour ?? ""}
        onValueChange={(hour) => update({ hour })}
        disabled={disabled}
      >
        <SelectTrigger
          id={id}
          className="w-24"
          aria-label={`${label}: hour`}
          aria-invalid={invalid || undefined}
        >
          <SelectValue placeholder="Hour" />
        </SelectTrigger>
        <SelectContent>
          {hours.map((hour) => (
            <SelectItem key={hour} value={hour}>
              {hour}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={parts?.minute ?? ""}
        onValueChange={(minute) => update({ minute })}
        disabled={disabled}
      >
        <SelectTrigger
          className="w-24"
          aria-label={`${label}: minutes`}
          aria-invalid={invalid || undefined}
        >
          <SelectValue placeholder="Min" />
        </SelectTrigger>
        <SelectContent>
          {minutes.map((minute) => (
            <SelectItem key={minute} value={minute}>
              {minute}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={parts?.period ?? ""}
        onValueChange={(period) => update({ period: period === "PM" ? "PM" : "AM" })}
        disabled={disabled}
      >
        <SelectTrigger
          className="w-24"
          aria-label={`${label}: AM or PM`}
          aria-invalid={invalid || undefined}
        >
          <SelectValue placeholder="AM/PM" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="AM">AM</SelectItem>
          <SelectItem value="PM">PM</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
