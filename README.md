# Bangladesh job ads: what employers ask for

A Kaggle notebook and a website that shows its results. The site is plain HTML, CSS and JavaScript and runs from the notebook's CSV files, so it needs no server.

```
docs/       the website (GitHub Pages serves this folder)
notebook/   the Kaggle notebook
```

## What the page can do
- Switch the skill list between all 5,549 ads and the 41 data and analyst ads, and search it.
- Tick the skills you already have to get a learning order built from the data and analyst ads.
- Group the most common locations by city, and pick your years of experience to see what share of ads you meet the minimum for.
- Read each posting month with the pointer or the arrow keys.

## Data
BDJobs job listings, a one-day snapshot of open ads (Kaggle: `aryanrahman/bdjobs-all-job-listings-20-november-5pm`). A skill counts once per ad when its words appear in the title or text fields the notebook detected. Experience uses the first number in the ad text as the minimum.

## Re-run it
1. Import `notebook/04_bd_job_market.ipynb` on Kaggle and add the dataset with *Add Input*.
2. Internet off, then *Save Version > Save and Run All*. Check the "Detected columns" printout. The last cell writes `project4_outputs.zip`.
3. Put these files in `docs/data/`: `site_skill_demand.csv`, `site_data_role_skills.csv`, `site_experience_bands.csv`, `site_top_location.csv`, `site_ads_per_month.csv`, `findings_4.txt`.
4. Test locally: `cd docs && python -m http.server 8000`, then open http://localhost:8000.

## Publish
Settings > Pages > *Deploy from a branch* > `main` > `/docs`. Edit `docs/config.js` to add your GitHub and notebook links.

## Limits
- One day's snapshot: 87% of the ads were posted in October 2025, so the page says nothing about hiring trends over time.
- Only 41 ads have a data, analyst or research title, so the data and analyst figures are a guide, not a measurement.
- Skill counts show what ads mention, not what employers test. Ads are not de-duplicated.
- "Communication or English" matches either word, so it counts many ads.
- The company column the notebook found held addresses, so the page does not show companies.
