Proposed Scenario:
You are building a component of an AI journaling assistant - let’s call it a Travel Memory Categorizor. The system takes in user-submitted travel memories and classifies them into thematic buckets. The tags are then used downstream for retrieval, storytelling, and personalization.

The entries are usually incomplete, multi-lingual, or noisy. Your system needs to make a best effort classification to gracefully handle edge cases and scale.

Some ideas:
Group list of travel memories by location (country/city)
Sort memories by time chronology within each location
Assign a theme to memory using a theme mapping
Handle missing or bad data gracefully

Example theme map (optional): 
“Food”: restaurant, cafe, coffee, wine, tasting
“Culture”: museum, temple, art, architecture
“Outdoors”: hike, beach, forest, mountain
“Shopping”: market, mall, souvenir, store

----

Tell me how you are going to architect this?

How would you use AI for this assignment?
You are free to use AI to write (determine) the code. 
How are you going to identify the theme? 
What are we going to do if a memory has different themes?
How do we handle imperfect inputs? Like typos or badly-written words?