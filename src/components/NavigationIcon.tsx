import { SquaresFourIcon } from "@phosphor-icons/react/dist/icons/SquaresFour";
import { StackIcon } from "@phosphor-icons/react/dist/icons/Stack";
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/icons/CalendarBlank";
import { ChartBarIcon } from "@phosphor-icons/react/dist/icons/ChartBar";
import { MedalIcon } from "@phosphor-icons/react/dist/icons/Medal";
import { BookmarksSimpleIcon } from "@phosphor-icons/react/dist/icons/BookmarksSimple";
import { ChatsTeardropIcon } from "@phosphor-icons/react/dist/icons/ChatsTeardrop";
import { TrophyIcon } from "@phosphor-icons/react/dist/icons/Trophy";
import { AtIcon } from "@phosphor-icons/react/dist/icons/At";
import { GearSixIcon } from "@phosphor-icons/react/dist/icons/GearSix";

const symbols = {
	"/": SquaresFourIcon,
	"/library": StackIcon,
	"/calendar": CalendarBlankIcon,
	"/insights": ChartBarIcon,
	"/badges": MedalIcon,
	"/lists": BookmarksSimpleIcon,
	"/community": ChatsTeardropIcon,
	"/leaderboard": TrophyIcon,
	"/profile": AtIcon,
	"/settings": GearSixIcon,
};

export function NavigationIcon({ path }: { path: keyof typeof symbols }) {
	const Symbol = symbols[path];
	return <Symbol size={20} weight="regular" aria-hidden="true" />;
}
