# ChatGPT

You are building a component of an AI journaling assistant - let’s call it a Travel Memory Categorizor. The system takes in user-submitted travel memories and classifies them into thematic buckets. The tags are then used downstream for retrieval, storytelling, and personalization. The entries are usually incomplete, multi-lingual, or noisy. Your system needs to make a best effort classification to gracefully handle edge cases and scale. Some ideas: Group list of travel memories by location (country/city) Sort memories by time chronology within each location Assign a theme to memory using a theme mapping Handle missing or bad data gracefully Example theme map (optional): “Food”: restaurant, cafe, coffee, wine, tasting “Culture”: museum, temple, art, architecture “Outdoors”: hike, beach, forest, mountain “Shopping”: market, mall, souvenir, store

--

Help me explore a few options to create this app. Some restrictions to keep in mind:
- We cannot use an AI / LLM block for the categorisation (no cheating)
- We can model this as a back-end service, as opposed to a full SaaS app or mobile app.

Expected outcome:
* PRD that I can then use with an AI agent to break down into concrete tasks.


----


We can have different users submitting memories in different langunages. Suggests alternatives to model this scenario. In particular, I want to know:
* How can we store memories in different languages.
* What considerations we need to make for the tokenisation step.
* How can we store thie multi-lingual dictionary efficiently.


----

I have this PRD.

--

[PASTED PRD]

--

I want to take an approach where, in order to support multi-lingual memories, we are going to translate everything into English. This should simplify the tokenisation and dictonary steps.

Please adjust the PRD to include this. Also, simplify the PRD, it's too verbose at this point.

-----

# Augment

From the prd.md file, create tasks to implement the feature described there. I want to review the tasks before you implement anything.

---

* Node.js
* MongoDB
* External API for translations
* We aren't deploy anywhere for now

--

Create the tasks to implement the back-end service with the three endpoints, plus the data layer.

Write simple unit tests for the logic for each of the modules in the pipeline.

---

Execute the plan and start implementing the back-end service.

---

Get the service running.