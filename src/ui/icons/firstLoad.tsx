// The catalog's icons the first load draws (D-528, D-451): the landing's sign-in. Apart from icons.tsx, which a file
// of the first load would pull whole into it (every icon the app uses); code elsewhere takes them from icons.tsx.
import { draw } from './Icon'

// An email: an envelope.
export const MailIcon = () => draw('M2.5 4.5h15v11h-15zM3 5l7 6 7-6')
