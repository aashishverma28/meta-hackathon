# Use an official Python slim image for a smaller footprint
FROM python:3.9-slim

# Set the working directory in the container
WORKDIR /app

# Copy the current directory contents into the container at /app
COPY . /app

# Install the Python dependencies (mainly Flask)
RUN pip install --no-cache-dir -r requirements.txt

# Make port 5000 available to the world outside this container
# Flask app binds to 5000 by default in app.py
EXPOSE 5000

# Define environment variable for production readiness
ENV PYTHONUNBUFFERED=1

# Command to run the application
CMD ["python", "app.py"]
