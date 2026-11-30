import { getAllPublishedDevices } from "@/lib/queries";
import { PhoneFinderClient } from "@/components/PhoneFinderClient";


export default async function HomePage() {
  const devices = await getAllPublishedDevices();
  return <PhoneFinderClient devices={devices} />;
}
