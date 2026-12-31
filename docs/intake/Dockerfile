FROM markt-app
COPY intake.py /app/intake.py
RUN chmod -R a+rX /app/app /app/intake.py
USER 65534:65534
CMD ["uvicorn", "intake:app", "--host", "0.0.0.0", "--port", "8011", "--no-access-log"]
