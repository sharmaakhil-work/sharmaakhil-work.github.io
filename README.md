# sharmaakhil-work.github.io

Personal portfolio of Akhil Sharma, senior backend engineer. Live at https://sharmaakhil-work.github.io

Next.js (static export), Tailwind CSS v4, Motion. All site copy lives in `src/content.ts`. Booking runs on a Google Apps Script in `apps-script/`.

```bash
npm install
npm run dev        # http://localhost:3000
npm run dev:mock   # the same, with a local stand-in for the booking backend
npm test
npm run deploy     # build and publish out/ to the gh-pages branch
```

Node.js 22.18 or newer is needed.

## Connect booking (once)

Until this is done, the contact form offers the visitor's own email app, and `/meet` shows an "Email me instead" button.

1. Sign in to the Google account whose calendar people should book. If you are signed in to several accounts, use a private window with only this one.
2. Open https://script.google.com and choose **New project**. Name it "Portfolio booking".
3. Open **Project Settings** (the gear) and tick **Show "appsscript.json" manifest file in editor**.
4. Back in the **Editor**, copy in the four files from `apps-script/`:
   - `appsscript.json`: replace the contents of the file that is already there.
   - `Code.js`: replace the contents of `Code.gs`.
   - `Slots.js` and `Config.js`: add two script files named `Slots` and `Config`, and paste each one in.
5. Check `Config`: your email address, hours, meeting length and limits. Save all files.
6. Choose `checkSetup` in the function list at the top and press **Run**. Google asks for permission to see when you are busy, to manage events on calendars you own, and to send email as you. The app is your own and unreviewed, so Google shows a warning first: choose **Advanced**, then **Go to Portfolio booking**.
7. The log should show how many free slots it found. Compare that with your calendar.
8. Choose **Deploy > New deployment**, then the gear and **Web app**. Set **Execute as** to **Me** and **Who has access** to **Anyone**. Press **Deploy** and copy the web app URL that ends in `/exec`.
9. Paste the URL into `deployedBookingApi` in `src/content.ts`. It is a public address, not a secret.
10. Run `npm run dev` and try it with a second email address of yours: request a time, open the link in the email, press the button, and check the invite and its Meet link. Then book a call on `/meet`. Delete the test events afterwards.
11. Run `npm run deploy`.

### Update the backend

After changing a file in `apps-script/`, paste it into the editor again. Then choose **Deploy > Manage deployments**, press the pencil, set **Version** to **New version** and press **Deploy**. This keeps the same URL. A new deployment would create a different one.

### Good to know

- Google Calendar marks new all-day events as **Free**, so they do not block a day by default. Set a day off to **Busy**.
- Only your primary calendar counts as busy. Add the IDs of other calendars to `BUSY_CALENDARS` in `Config`. This account must be able to see them.
- If a confirm link shows a Google Drive error, your browser is signed in to several Google accounts. Open the link in a private window.
- To cancel every open confirm link, delete `SECRET` in **Project Settings > Script properties**.
- To stop bookings at once, choose **Deploy > Manage deployments** and archive the deployment. The site falls back to email.

## Medium

Set `medium` in `src/content.ts` to your username without the `@`. The Writing section and the Medium link stay hidden until then.

## GitHub and Medium data

`npm run build` first refreshes `src/data/github.json` and `src/data/medium.json` from public pages, so no token is involved. If a source fails, its saved file is used and the build carries on. Commit these files when they change, so the saved copy stays recent. The site shows the data from its last deploy.

Private contributions appear in the grid only if you turn on **Private contributions** in the contribution settings on your GitHub profile.

## How booking works

- The site is static. It asks the Apps Script for a list of times, each marked free or blocked. Google's free/busy service gives the script only start and end times, so event titles and guests never reach it.
- **Contact form, "Request a time":** you get an email with one signed link per time. Opening a link shows a page. Only its button creates the event, after checking that the time is still free. One request can be confirmed once, and each link expires when its time starts.
- **`/meet`:** books directly and shows the Meet link. The page is not linked from the home page or listed in search results. Share it with people you want to skip the confirmation.
- **Limits:** Apps Script does not reveal visitors' IP addresses, so limits count per email address and in total per day. They are in `apps-script/Config.js`.
- The tests and the mock run the real files in `apps-script/` with stand-ins for Google's services. At http://localhost:8787 you can read the emails the mock would have sent and switch on failures.
