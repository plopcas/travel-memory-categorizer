# Product Requirements Document (PRD)

**Product Name**: Travel Memory Categorizer

---

## 1. Problem Statement

Users submit unstructured travel memories in multiple languages (e.g., “coffee in Paris with Anna, 2019”, “Museo del Prado Madrid”, “山でハイキングした”). To enable retrieval, storytelling, and personalization, these must be structured into fields:

* **Location** (country, city if possible)
* **Time** (chronological, partial dates allowed)
* **Theme** (food, culture, outdoors, etc., customisable)

System must handle incomplete/noisy data and scale to large datasets.

---

## 2. Goals

* **Translate to English**: Standardise text into English before processing to simplify tokenisation and keyword matching.
* **Extract Location**: Detect and normalise country/city.
* **Extract Time**: Parse year/month/day or mark as unknown.
* **Classify Theme**: Keyword/ontology mapping into predefined or user-defined categories.
* **Error Handling**: Default to “Unknown” or “Miscellaneous” where extraction fails.
* **Scalable API Service**: Provide endpoints for ingestion, categorisation, and retrieval.

---

## 3. Non-Goals

* Building UI or mobile apps.
* Free-form semantic reasoning with large LLMs.
* Photo/video tagging (text only).

---

## 4. Users & Use Cases

* **Downstream services** (retrieval, storytelling, recommendation).
* Example:

  * Fetch “Food” memories in Japan.
  * Build chronological travel timelines.
  * Suggest related past experiences.

---

## 5. Functional Requirements

### Input

* Free-text memory (any language).
* Optional metadata: date, location, tags.

### Processing

1. **Preprocessing**

   * Translate to English.
   * Normalise text (lowercase, punctuation cleanup).

2. **Location Extraction**

   * Gazetteer lookup (Geonames, etc.).
   * Approximate string matching for noisy data.

3. **Time Extraction**

   * Parse multiple formats (“2019”, “Aug 2021”, “summer 2022”).
   * Support approximate/fuzzy dates.

4. **Theme Classification**

   * Dictionary/keyword mapping (food, culture, outdoors, etc.).
   * Allow multiple themes and user-defined categories.

5. **Error Handling**

   * No location → “Unknown”.
   * No date → “Unknown”.
   * No theme → “Miscellaneous”.

### Output

Structured JSON object:

```json
{
  "id": "uuid",
  "original_text": "coffee in Paris with Anna, 2019",
  "translated_text": "coffee in Paris with Anna, 2019",
  "location": { "country": "France", "city": "Paris" },
  "date": "2019-01-01",
  "theme": ["Food"],
  "language": "en"
}
```

---

## 6. System Design

* **API**: `/ingest`, `/memories`, `/search`.
* **Pipeline**: Translation → Preprocessing → Extraction → Classification.
* **Data**:
  * Gazetteer for places.
  * Keyword dictionary for themes.
* **Storage**: Document DB (Mongo/Elastic).

---

## 7. Edge Cases

* Mixed language input: translated before classification.
* Ambiguous place (“Springfield”) → fallback “Unknown”.
* Vague date (“last summer”) → store approximate year/season.

---

## 8. Scalability

* Stateless workers scale horizontally.
* In-memory caching for gazetteer and dictionary.
* Sharding storage by user ID.

---

