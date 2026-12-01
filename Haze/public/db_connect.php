    <?php
    // This is where you put the details for your database.
    $servername = "localhost"; 
    $username = "your_mysql_username"; // *** CHANGE THIS: Use the username you log in with for MySQL. ***
    $password = "your_mysql_password"; // *** CHANGE THIS: Use the password for your MySQL username. ***
    $dbname = "Haze_DB"; // This is the name of the database you created earlier.

    // This line tries to connect to the database.
    $conn = new mysqli($servername, $username, $password, $dbname);

    // This checks if the connection failed. If it did, it stops and shows an error.
    if ($conn->connect_error) {
        die("Connection failed: " . $conn->connect_error);
    }
    ?>
    ```
    
