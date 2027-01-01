/* Keep the existing Office biography links usable with the shorter homepage. */
(function () {
  'use strict';
  // The Office menu uses pushState, so its clicks do not fire hashchange.
  var bio = document.querySelector('#about details');
  if (bio) {
    if (location.hash === '#about') bio.open = true;
    window.addEventListener('hashchange', function () {
      if (location.hash === '#about') bio.open = true;
    });
    document.addEventListener('click', function (event) {
      if (event.target.closest('a[href="#about"],a[href="/#about"]')) bio.open = true;
    });
  }
})();
