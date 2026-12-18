"use client";

import { PlusIcon } from "lucide-react";
import { FieldType } from "@/generated/prisma/enums";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { fieldTypeLabels } from "@/lib/survey/field-types";

const groups: { label: string; types: FieldType[] }[] = [
  {
    label: "Text",
    types: [
      FieldType.SHORT_TEXT,
      FieldType.LONG_TEXT,
      FieldType.NUMBER,
      FieldType.EMAIL,
      FieldType.PHONE,
      FieldType.URL,
    ],
  },
  { label: "Choices", types: [FieldType.SELECT, FieldType.RADIO, FieldType.CHECKBOXES] },
  {
    label: "Date, time and media",
    types: [FieldType.TIME, FieldType.DAY_OF_WEEK, FieldType.IMAGE],
  },
  { label: "Layout and consent", types: [FieldType.SECTION_HEADING, FieldType.TERMS] },
];

export function AddFieldMenu({ onAdd }: { onAdd: (type: FieldType) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline">
          <PlusIcon aria-hidden="true" />
          Add field
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-[min(32rem,70vh)] w-64 overflow-y-auto">
        {groups.map((group, index) => (
          <div key={group.label}>
            {index > 0 ? <DropdownMenuSeparator /> : null}
            <DropdownMenuLabel>{group.label}</DropdownMenuLabel>
            {group.types.map((type) => (
              <DropdownMenuItem key={type} className="min-h-11" onSelect={() => onAdd(type)}>
                {fieldTypeLabels[type]}
              </DropdownMenuItem>
            ))}
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
