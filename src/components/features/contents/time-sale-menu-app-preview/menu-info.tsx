import type { ITimeSaleMenu } from "@/models/timeSaleMenus";
import {
  formatTimeSaleMenuAppTreatmentType,
  menuStoreName,
} from "@/utils/timeSaleMenus";

export function TimeSaleMenuInfo({ menu }: { menu: ITimeSaleMenu }) {
  const treatmentLabel = formatTimeSaleMenuAppTreatmentType(menu.treatmentType);
  const treatment = [treatmentLabel, menu.cutOption?.trim()]
    .filter(Boolean)
    .join(", ");

  return (
    <dl className="mt-3 space-y-2 rounded-xl bg-[#F8F9FB] p-3 text-[14px]">
      <div className="flex">
        <dt className="w-[68px] shrink-0 font-semibold leading-[22px] text-[#99A2AD]">
          매장명
        </dt>
        <dd className="min-w-0 break-words leading-5 text-[#525A66]">
          {menuStoreName(menu)}
        </dd>
      </div>
      <div className="flex">
        <dt className="w-[68px] shrink-0 font-semibold leading-[22px] text-[#99A2AD]">
          시술 종류
        </dt>
        <dd className="min-w-0 break-words leading-5 text-[#525A66]">
          {treatment}
        </dd>
      </div>
    </dl>
  );
}
