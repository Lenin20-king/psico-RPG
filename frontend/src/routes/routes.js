import { PageSkeleton } from "../components/skeleton.component.js";
import { ArsenalPage } from "../pages/arsenal.page.js";
import { BattlePage } from "../pages/battle.page.js";
import { CompletedPage } from "../pages/completed.page.js";
import { LoginPage } from "../pages/login.page.js";
import { NotesPage } from "../pages/notes.page.js";
import { OnboardingPage } from "../pages/onboarding.page.js";
import { PatientsPage } from "../pages/patients.page.js";
import { QuestionsHistoryPage } from "../pages/questions-history.page.js";
import { TherapyPage } from "../pages/therapy.page.js";
import { TodayPage } from "../pages/today.page.js";

const routes = [
  { path: "/login", render: LoginPage },
  { path: "/onboarding", render: OnboardingPage },
  { path: "/patients", render: PatientsPage, skeleton: PageSkeleton },
  { path: "/", render: TodayPage, skeleton: PageSkeleton },
  { path: "/arsenal", render: ArsenalPage, skeleton: PageSkeleton },
  { path: "/completed", render: CompletedPage, skeleton: PageSkeleton },
  { path: "/therapy", render: TherapyPage, skeleton: PageSkeleton },
  { path: "/questions-history", render: QuestionsHistoryPage, skeleton: PageSkeleton },
  { path: "/notes", render: NotesPage, skeleton: PageSkeleton },
  { path: "/battle", render: BattlePage, skeleton: PageSkeleton },
];

export { routes };
