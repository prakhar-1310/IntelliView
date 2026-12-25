import { Suspense } from "react";
import AddProblem from "../../../views/AddProblem";

export const metadata = { title: "Add Problem" };

export default function Page() {
  // AddProblem reads ?edit=..., which is only known in the browser
  return (
    <Suspense>
      <AddProblem />
    </Suspense>
  );
}
