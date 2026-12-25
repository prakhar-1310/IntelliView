import HomePage from "../views/HomePage";
import RedirectSignedIn from "./RedirectSignedIn";

export default function Page() {
  return (
    <>
      <RedirectSignedIn />
      <HomePage />
    </>
  );
}
