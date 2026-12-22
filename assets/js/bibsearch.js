import { highlightSearchTerm } from "./highlight-search-term.js";

document.addEventListener("DOMContentLoaded", function () {
  const input = document.getElementById("bibsearch");
  const status = document.getElementById("bibsearch-status");
  const normalize = (text) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/\s+/g, " ").trim();

  // Index the displayed year and full venue, without matching a different year in the copied BibTeX.
  const papers = Array.from(document.querySelectorAll(".bibliography > li"), (element) => {
    const fields = element.querySelectorAll(".venue-name, time, .title, .author, .periodical, .citation-header strong");
    const values = Array.from(fields, (field) => field.textContent);
    values.push(element.querySelector(".title a")?.href);
    const text = normalize(values.join(" "));
    const key = element.querySelector(".publication-body")?.id.toLowerCase();
    return { element, text, key };
  });

  const filterItems = (searchTerm) => {
    const query = normalize(searchTerm);
    const words = query.split(" ");
    let count = 0;
    document.querySelectorAll(".bibliography.unloaded").forEach((element) => element.classList.remove("unloaded"));
    papers.forEach(({ element, text, key }) => {
      const match = query === key || words.every((word) => text.includes(word));
      element.classList.toggle("unloaded", !match);
      if (match) count++;
    });
    highlightSearchTerm({ search: searchTerm.trim().toLowerCase(), selector: ".bibliography > li:not(.unloaded)" });
    if (status) {
      const results = count ? `${count} ${count === 1 ? "paper" : "papers"}` : "No matching papers. Try another title, author, venue or year.";
      status.textContent = query ? results : "";
    }

    document.querySelectorAll("h2.bibliography").forEach(function (element) {
      let iterator = element.nextElementSibling; // get next sibling element after h2, which can be h3 or ol
      let hideFirstGroupingElement = true;
      // iterate until next group element (h2), which is already selected by the querySelectorAll(-).forEach(-)
      while (iterator && iterator.tagName !== "H2") {
        if (iterator.tagName === "OL") {
          const ol = iterator;
          const unloadedSiblings = ol.querySelectorAll(":scope > li.unloaded");
          const totalSiblings = ol.querySelectorAll(":scope > li");

          if (unloadedSiblings.length === totalSiblings.length) {
            ol.previousElementSibling.classList.add("unloaded"); // Add the '.unloaded' class to the previous grouping element (e.g. year)
            ol.classList.add("unloaded"); // Add the '.unloaded' class to the OL itself
          } else {
            hideFirstGroupingElement = false; // there is at least some visible entry, don't hide the first grouping element
          }
        }
        iterator = iterator.nextElementSibling;
      }
      // Add unloaded class to first grouping element (e.g. year) if no item left in this group
      if (hideFirstGroupingElement) {
        element.classList.add("unloaded");
      }
    });
  };

  let timeoutId;
  const updateInputField = () => {
    clearTimeout(timeoutId);
    const hashValue = decodeURIComponent(window.location.hash.substring(1)); // Remove the '#' character
    input.value = hashValue;
    filterItems(hashValue);
  };

  // Wait for a pause in typing before updating results.
  input.addEventListener("input", function () {
    clearTimeout(timeoutId); // Clear the previous timeout
    timeoutId = setTimeout(filterItems, 300, this.value);
  });

  window.addEventListener("hashchange", updateInputField); // Update the filter when the hash changes

  updateInputField(); // Update filter when page loads
});
