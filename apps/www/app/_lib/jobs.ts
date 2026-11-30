import jobsFile from '../../../../datasets/opportunities/jobs.json'

/* The portal's `open` flag is as of the day it was read; a post whose closing day has passed since is shut,
   whatever the flag says. Today is Manila's, and a post is open through its closing day. */
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })

export type Job = (typeof jobsFile.jobs)[number]

/** The posts still taking applications today. */
export const openJobs = (): Job[] => {
	const now = today()
	return jobsFile.jobs.filter((j) => j.open && (!j.closes || j.closes >= now))
}

/** The offices with a post still open, and how many each has. */
export const hiringOffices = (jobs = openJobs()) =>
	jobsFile.offices
		.map((o) => ({ ...o, open: jobs.filter((j) => j.office.toLowerCase() === o.name.toLowerCase()).length }))
		.filter((o) => o.open > 0)
