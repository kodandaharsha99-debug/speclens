import { getAllPublishedDevices, getDevicesBySlugs } from "@/lib/queries";
import { CompareClient } from "@/components/CompareClient";


export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ phones?: string }>;
}) {
  const { phones } = await searchParams;
  const slugs = phones
    ? phones
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 3)
    : ["oneplus-13", "iqoo-13"];

  const [allDevices, selectedDevices] = await Promise.all([
    getAllPublishedDevices(),
    getDevicesBySlugs(slugs),
  ]);

  return (
    <CompareClient
      allDevices={allDevices}
      selectedDevices={selectedDevices}
    />
  );
}
