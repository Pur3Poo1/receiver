window.addEventListener("beforeunload", function(event) {
  var xhr = new XMLHttpRequest();
  xhr.open("GET", "/stop_checking_thread/", true); // true означает асинхронный запрос
  xhr.onreadystatechange = function() {
    if (xhr.readyState === 4 && xhr.status === 200) {
      console.log("Thread stopped successfully");
    }
  };
  xhr.send();
});
