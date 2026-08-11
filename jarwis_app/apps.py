# from django.apps import AppConfig
#
# class JarwisAppConfig(AppConfig):
#     default_auto_field = 'django.db.models.BigAutoField'
#     name = 'jarwis_app'
#
#     def ready(self):
#         from .rag import index_ufar_data
#         try:
#             index_ufar_data()
#         except Exception as e:
#             print(f"RAG indexing failed: {e}")


from django.apps import AppConfig

class JarwisAppConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'jarwis_app'

    def ready(self):
        # Do NOT index automatically – it freezes the server.
        # Run indexing once manually via Django shell.
        pass

#
